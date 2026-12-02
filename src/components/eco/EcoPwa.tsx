'use client';

import { useEffect, useState } from 'react';
import styles from './eco.module.css';

const QUEUE_KEY = 'eco-offline-queue-v1';

type QueueItem = {
  id: string;
  kind: 'bird' | 'water';
  payload: Record<string, unknown>;
  createdAt: string;
};

function readQueue(): QueueItem[] {
  try {
    const raw = localStorage.getItem(QUEUE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeQueue(items: QueueItem[]) {
  localStorage.setItem(QUEUE_KEY, JSON.stringify(items));
}

export function enqueueOfflineObservation(kind: 'bird' | 'water', payload: Record<string, unknown>) {
  if (typeof window === 'undefined') return;
  const items = readQueue();
  items.push({
    id: `q_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
    kind,
    payload,
    createdAt: new Date().toISOString(),
  });
  writeQueue(items);
  window.dispatchEvent(new Event('eco-offline-queue'));
}

async function flushQueue() {
  const items = readQueue();
  if (!items.length || !navigator.onLine) return;
  const remaining: QueueItem[] = [];
  for (const item of items) {
    try {
      const res = await fetch(item.kind === 'bird' ? '/api/eco/birds' : '/api/eco/water', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(item.payload),
      });
      if (!res.ok) remaining.push(item);
    } catch {
      remaining.push(item);
    }
  }
  writeQueue(remaining);
  window.dispatchEvent(new Event('eco-offline-queue'));
}

export default function EcoPwa() {
  const [pending, setPending] = useState(0);
  const [online, setOnline] = useState(true);

  useEffect(() => {
    if ('serviceWorker' in navigator) {
      void navigator.serviceWorker.register('/eco-sw.js').catch(() => undefined);
    }

    const sync = () => {
      setOnline(navigator.onLine);
      setPending(readQueue().length);
      if (navigator.onLine) void flushQueue();
    };

    sync();
    window.addEventListener('online', sync);
    window.addEventListener('offline', sync);
    window.addEventListener('eco-offline-queue', sync);
    return () => {
      window.removeEventListener('online', sync);
      window.removeEventListener('offline', sync);
      window.removeEventListener('eco-offline-queue', sync);
    };
  }, []);

  if (online && pending === 0) return null;

  return (
    <div className={styles.pwaBanner} role="status">
      {!online ? <span>Офлайн-режим · записи збережуться локально</span> : null}
      {pending > 0 ? <span>У черзі: {pending} · синхронізація {online ? 'зараз' : 'після мережі'}</span> : null}
    </div>
  );
}
