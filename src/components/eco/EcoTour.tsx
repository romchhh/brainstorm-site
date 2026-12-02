'use client';

import { useCallback, useEffect, useLayoutEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import type { EcoTourStep, TourPlacement } from '@/lib/eco/tour';
import styles from './EcoTour.module.css';

const SPOTLIGHT_PADDING = 10;
const TOOLTIP_GAP = 14;

type Rect = { top: number; left: number; width: number; height: number };

function findVisibleTourTarget(targetId: string): HTMLElement | null {
  const nodes = document.querySelectorAll<HTMLElement>(`[data-tour="${targetId}"]`);
  for (const node of nodes) {
    const rect = node.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) continue;
    const style = window.getComputedStyle(node);
    if (style.display === 'none' || style.visibility === 'hidden') continue;
    return node;
  }
  return nodes[0] ?? null;
}

function measureTarget(targetId?: string): Rect | null {
  if (!targetId) return null;
  const el = findVisibleTourTarget(targetId);
  if (!el) return null;
  const rect = el.getBoundingClientRect();
  return {
    top: rect.top - SPOTLIGHT_PADDING,
    left: rect.left - SPOTLIGHT_PADDING,
    width: rect.width + SPOTLIGHT_PADDING * 2,
    height: rect.height + SPOTLIGHT_PADDING * 2,
  };
}

function tooltipPosition(
  target: Rect | null,
  placement: TourPlacement,
  tooltipSize: { width: number; height: number },
): { top: number; left: number } {
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const margin = 12;
  const w = tooltipSize.width;
  const h = tooltipSize.height;

  if (!target || placement === 'center') {
    return {
      top: Math.max(margin, (vh - h) / 2),
      left: Math.max(margin, (vw - w) / 2),
    };
  }

  let top = target.top + target.height + TOOLTIP_GAP;
  let left = target.left + target.width / 2 - w / 2;

  if (placement === 'top') {
    top = target.top - h - TOOLTIP_GAP;
  } else if (placement === 'left') {
    top = target.top + target.height / 2 - h / 2;
    left = target.left - w - TOOLTIP_GAP;
  } else if (placement === 'right') {
    top = target.top + target.height / 2 - h / 2;
    left = target.left + target.width + TOOLTIP_GAP;
  }

  top = Math.min(Math.max(margin, top), vh - h - margin);
  left = Math.min(Math.max(margin, left), vw - w - margin);
  return { top, left };
}

async function waitForTarget(targetId: string, timeoutMs = 3500): Promise<boolean> {
  const started = Date.now();
  return new Promise((resolve) => {
    const tick = () => {
      if (findVisibleTourTarget(targetId)) {
        resolve(true);
        return;
      }
      if (Date.now() - started >= timeoutMs) {
        resolve(false);
        return;
      }
      requestAnimationFrame(tick);
    };
    tick();
  });
}

type Props = {
  steps: EcoTourStep[];
  open: boolean;
  onComplete: () => void;
  onSkip?: () => void;
  firstName?: string;
  onStepChange?: (step: EcoTourStep) => void;
};

export default function EcoTour({
  steps,
  open,
  onComplete,
  onSkip,
  firstName,
  onStepChange,
}: Props) {
  const [stepIndex, setStepIndex] = useState(0);
  const [targetRect, setTargetRect] = useState<Rect | null>(null);
  const [tooltipPos, setTooltipPos] = useState({ top: 0, left: 0 });
  const [mounted, setMounted] = useState(false);
  const [stepReady, setStepReady] = useState(false);

  const step = steps[stepIndex] ?? steps[0];
  const isFirst = stepIndex === 0;
  const isLast = stepIndex === steps.length - 1;
  const placement = step?.placement ?? (step?.target ? 'bottom' : 'center');

  const refreshGeometry = useCallback(() => {
    const targetId = step?.target;
    if (targetId) {
      findVisibleTourTarget(targetId)?.scrollIntoView({
        behavior: 'smooth',
        block: 'center',
        inline: 'nearest',
      });
    }

    window.requestAnimationFrame(() => {
      const rect = measureTarget(targetId);
      setTargetRect(rect);

      const tooltipEl = document.getElementById('eco-tour-tooltip');
      const size = tooltipEl
        ? { width: tooltipEl.offsetWidth, height: tooltipEl.offsetHeight }
        : { width: 340, height: 260 };
      setTooltipPos(tooltipPosition(rect, placement, size));
    });
  }, [step?.target, placement]);

  useEffect(() => setMounted(true), []);

  useEffect(() => {
    if (!open) {
      setStepIndex(0);
      setStepReady(false);
      setTargetRect(null);
      return;
    }
    setStepIndex(0);
  }, [open]);

  useEffect(() => {
    if (!open || !step) return;
    onStepChange?.(step);
    // intentionally keyed by step index/id
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, stepIndex, step?.id, onStepChange]);

  useEffect(() => {
    if (!open || !step) return;
    let cancelled = false;
    setStepReady(false);
    setTargetRect(null);

    const prepare = async () => {
      await new Promise((r) => setTimeout(r, 220));
      if (cancelled) return;
      if (step.target) await waitForTarget(step.target);
      if (cancelled) return;
      setStepReady(true);
    };

    void prepare();
    return () => {
      cancelled = true;
    };
  }, [open, step, stepIndex]);

  useLayoutEffect(() => {
    if (!open || !stepReady) return;
    refreshGeometry();
    const onResize = () => refreshGeometry();
    window.addEventListener('resize', onResize);
    window.addEventListener('scroll', onResize, true);
    return () => {
      window.removeEventListener('resize', onResize);
      window.removeEventListener('scroll', onResize, true);
    };
  }, [refreshGeometry, stepReady, stepIndex, open]);

  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, [open]);

  if (!mounted || !open || !step) return null;

  const title =
    step.id === 'welcome' && firstName
      ? `${step.title.replace('!', '')}, ${firstName}!`
      : step.title;

  const goNext = () => {
    if (isLast) onComplete();
    else setStepIndex((i) => i + 1);
  };

  const handleSkip = () => {
    if (onSkip) onSkip();
    else onComplete();
  };

  return createPortal(
    <div className={styles.root} role="dialog" aria-modal="true" aria-labelledby="eco-tour-title">
      <div className={styles.dim} aria-hidden />

      {stepReady && targetRect ? (
        <div
          className={styles.spotlight}
          style={{
            top: targetRect.top,
            left: targetRect.left,
            width: targetRect.width,
            height: targetRect.height,
          }}
        />
      ) : null}

      <div
        id="eco-tour-tooltip"
        className={`${styles.tooltip} ${!stepReady ? styles.tooltipHidden : ''}`}
        style={{ top: tooltipPos.top, left: tooltipPos.left }}
      >
        <div className={styles.meta}>
          <span className={styles.stepLabel}>
            Крок {stepIndex + 1} з {steps.length}
          </span>
          {step.section ? <span className={styles.sectionLabel}>{step.section}</span> : null}
        </div>

        <h2 id="eco-tour-title" className={styles.title}>
          {title}
        </h2>
        <p className={styles.description}>{step.description}</p>

        {step.tips?.length ? (
          <ul className={styles.tips}>
            {step.tips.map((tip) => (
              <li key={tip}>
                <span className={styles.tipDot} aria-hidden />
                <span>{tip}</span>
              </li>
            ))}
          </ul>
        ) : null}

        <div className={styles.actions}>
          {!isFirst ? (
            <button
              type="button"
              className="ui-btn ui-btn--outline"
              disabled={!stepReady}
              onClick={() => setStepIndex((i) => Math.max(0, i - 1))}
            >
              Назад
            </button>
          ) : null}
          <button
            type="button"
            className="ui-btn ui-btn--primary"
            disabled={!stepReady}
            onClick={goNext}
          >
            {isLast ? 'Почати роботу' : 'Далі'}
          </button>
        </div>

        <button type="button" className={styles.skip} onClick={handleSkip}>
          Розберуся сам
        </button>

        <div className={styles.dots} aria-hidden>
          {steps.map((_, i) => (
            <span key={i} className={`${styles.dot} ${i === stepIndex ? styles.dotOn : ''}`} />
          ))}
        </div>
      </div>
    </div>,
    document.body,
  );
}
