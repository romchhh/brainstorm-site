'use client';

import { useEffect, useMemo, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import 'leaflet.markercluster/dist/MarkerCluster.css';
import 'leaflet.markercluster/dist/MarkerCluster.Default.css';
import { createMarkerLayer, ensureLeafletCluster } from './leafletCluster';
import styles from './eco.module.css';

export type EcoMapPoint = {
  id: string;
  lat: number;
  lng: number;
  title: string;
  subtitle?: string;
  confirmed?: boolean;
  meta?: string;
  detail?: string;
  photo?: string;
  kind?: 'bird' | 'water';
};

type Props = {
  points: EcoMapPoint[];
  pickMode?: boolean;
  pickValue?: { lat: number; lng: number } | null;
  onPick?: (coords: { lat: number; lng: number }) => void;
  center?: { lat: number; lng: number };
  zoom?: number;
  selectedId?: string | null;
  onSelect?: (id: string) => void;
  showLegend?: boolean;
  tall?: boolean;
  cluster?: boolean;
};

const PICK_MARKER_HTML =
  '<span style="display:block;width:16px;height:16px;border-radius:50%;background:#111;border:2px solid #fff;box-shadow:0 2px 6px rgba(0,0,0,.35)"></span>';

function fillFor(point: EcoMapPoint, selected: boolean) {
  if (selected) return '#111';
  // TZ: green = confirmed photo, yellow = without photo (birds and water)
  return point.confirmed ? '#2f9e62' : '#e0a100';
}

function popupHtml(point: EcoMapPoint) {
  const parts = [
    `<strong>${escapeHtml(point.title)}</strong>`,
    point.subtitle ? `<div>${escapeHtml(point.subtitle)}</div>` : '',
    point.meta ? `<div>${escapeHtml(point.meta)}</div>` : '',
    point.detail ? `<div style="margin-top:6px;font-size:12px;line-height:1.4">${escapeHtml(point.detail)}</div>` : '',
    `<div style="margin-top:6px">${point.confirmed ? '🟢 Підтверджено фото' : '🟡 Без фото'}</div>`,
    point.photo
      ? `<img src="${escapeAttr(point.photo)}" alt="" style="width:100%;max-height:160px;object-fit:cover;margin-top:8px;border-radius:10px" />`
      : '',
  ];
  return parts.filter(Boolean).join('');
}

function escapeHtml(value: string) {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function escapeAttr(value: string) {
  return escapeHtml(value).replace(/'/g, '&#39;');
}

export default function EcoMap({
  points,
  pickMode,
  pickValue,
  onPick,
  center,
  zoom = 11,
  selectedId,
  onSelect,
  showLegend = true,
  tall,
  cluster = true,
}: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const layerRef = useRef<L.LayerGroup | null>(null);
  const pickMarkerRef = useRef<L.Marker | null>(null);
  const onPickRef = useRef(onPick);
  const onSelectRef = useRef(onSelect);
  const pickModeRef = useRef(pickMode);
  const clusterRef = useRef(cluster);

  onPickRef.current = onPick;
  onSelectRef.current = onSelect;
  pickModeRef.current = Boolean(pickMode);
  clusterRef.current = cluster;

  const mapCenter = useMemo(() => {
    if (center) return center;
    if (pickValue) return pickValue;
    if (points[0]) return { lat: points[0].lat, lng: points[0].lng };
    return { lat: 50.7478, lng: 25.3258 };
  }, [center, pickValue, points]);

  const hasBirds = points.some((p) => p.kind !== 'water');
  const hasWater = points.some((p) => p.kind === 'water');

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    ensureLeafletCluster();

    const stale = el as HTMLElement & { _leaflet_id?: number };
    if (stale._leaflet_id) {
      stale._leaflet_id = undefined;
      el.replaceChildren();
    }

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    delete (L.Icon.Default.prototype as any)._getIconUrl;
    L.Icon.Default.mergeOptions({
      iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
      iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
      shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
    });

    const map = L.map(el, {
      center: [mapCenter.lat, mapCenter.lng],
      zoom,
      scrollWheelZoom: true,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OSM</a>',
    }).addTo(map);

    layerRef.current = L.layerGroup().addTo(map);
    mapRef.current = map;

    const onClick = (e: L.LeafletMouseEvent) => {
      if (!pickModeRef.current) return;
      onPickRef.current?.({
        lat: Number(e.latlng.lat.toFixed(6)),
        lng: Number(e.latlng.lng.toFixed(6)),
      });
    };
    map.on('click', onClick);

    requestAnimationFrame(() => {
      map.invalidateSize();
    });

    return () => {
      map.off('click', onClick);
      map.remove();
      stale._leaflet_id = undefined;
      el.replaceChildren();
      mapRef.current = null;
      layerRef.current = null;
      pickMarkerRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (!pickValue) {
      pickMarkerRef.current?.remove();
      pickMarkerRef.current = null;
      return;
    }

    const icon = L.divIcon({
      className: '',
      html: PICK_MARKER_HTML,
      iconSize: [16, 16],
      iconAnchor: [8, 8],
    });

    if (!pickMarkerRef.current) {
      pickMarkerRef.current = L.marker([pickValue.lat, pickValue.lng], { icon }).addTo(map);
      pickMarkerRef.current.bindPopup(`${pickValue.lat.toFixed(5)}, ${pickValue.lng.toFixed(5)}`);
    } else {
      pickMarkerRef.current.setLatLng([pickValue.lat, pickValue.lng]);
      pickMarkerRef.current.setPopupContent(`${pickValue.lat.toFixed(5)}, ${pickValue.lng.toFixed(5)}`);
    }

    if (pickMode) {
      map.setView([pickValue.lat, pickValue.lng], Math.max(map.getZoom(), zoom));
    }
  }, [pickValue, pickMode, zoom]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (layerRef.current) {
      map.removeLayer(layerRef.current);
      layerRef.current = null;
    }

    if (pickMode) return;

    const layer = createMarkerLayer(Boolean(cluster) && points.length > 1);
    layer.addTo(map);
    layerRef.current = layer;

    for (const point of points) {
      const selected = selectedId === point.id;
      const marker = L.circleMarker([point.lat, point.lng], {
        radius: selected ? 13 : 9,
        color: '#111',
        weight: selected ? 3 : 2,
        fillColor: fillFor(point, selected),
        fillOpacity: selected ? 1 : 0.92,
      });
      marker.bindPopup(popupHtml(point), { maxWidth: 280 });
      marker.on('click', () => onSelectRef.current?.(point.id));
      layer.addLayer(marker);
    }

    if (!points.length) return;

    if (selectedId) {
      const selected = points.find((p) => p.id === selectedId);
      if (selected) {
        map.flyTo([selected.lat, selected.lng], Math.max(map.getZoom(), 14), { duration: 0.45 });
        return;
      }
    }

    if (points.length === 1) {
      map.setView([points[0].lat, points[0].lng], 13);
      return;
    }

    const bounds = L.latLngBounds(points.map((p) => [p.lat, p.lng] as [number, number]));
    map.fitBounds(bounds.pad(0.18), { animate: true, maxZoom: 14 });
  }, [points, selectedId, pickMode, cluster]);

  return (
    <div className={`${styles.mapBox} ${tall ? styles.mapTall : ''}`}>
      <div ref={containerRef} style={{ width: '100%', height: '100%' }} />
      {showLegend && !pickMode ? (
        <div className={styles.mapLegend} aria-hidden>
          {hasBirds || (!hasBirds && !hasWater) ? (
            <>
              <span>
                <span className={`${styles.dot} ${styles.dotOk}`} /> +фото
              </span>
              <span>
                <span className={`${styles.dot} ${styles.dotWarn}`} /> без фото
              </span>
            </>
          ) : null}
          {hasWater && hasBirds ? <span>· вода / птахи</span> : null}
          {hasWater && !hasBirds ? (
            <>
              <span>
                <span className={`${styles.dot} ${styles.dotOk}`} /> вода +фото
              </span>
              <span>
                <span className={`${styles.dot} ${styles.dotWarn}`} /> вода без фото
              </span>
            </>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
