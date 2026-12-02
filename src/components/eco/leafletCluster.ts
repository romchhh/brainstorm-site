import type { MarkerClusterGroupOptions } from 'leaflet';
import L from 'leaflet';

let loaded = false;

/**
 * leaflet.markercluster 1.x mutates the global `L` free variable.
 * In Webpack/Next the imported default can be a different object, so we
 * explicitly bind window.L before requiring the plugin.
 */
export function ensureLeafletCluster() {
  if (typeof window === 'undefined') return false;
  if (loaded && typeof L.markerClusterGroup === 'function') return true;

  const g = window as Window & { L?: typeof L };
  g.L = L;

  // eslint-disable-next-line @typescript-eslint/no-require-imports
  require('leaflet.markercluster');
  loaded = true;
  return typeof L.markerClusterGroup === 'function';
}

export function createMarkerLayer(cluster: boolean, options?: MarkerClusterGroupOptions) {
  if (cluster && ensureLeafletCluster() && typeof L.markerClusterGroup === 'function') {
    return L.markerClusterGroup({
      showCoverageOnHover: false,
      maxClusterRadius: 48,
      spiderfyOnMaxZoom: true,
      disableClusteringAtZoom: 16,
      ...options,
    });
  }
  return L.layerGroup();
}
