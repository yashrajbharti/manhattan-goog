import React, { useEffect, useMemo, useRef } from 'react';
import L from 'leaflet';
import { MapPinOff } from 'lucide-react';
import {
  DEFAULT_ACTIVE_TRACKS,
  type ActiveTracksPair,
  type JobListing,
  type JobTrack,
} from '../types';
import { isRemoteJob } from '../utils/filters';
import type { Dictionary } from '../utils/i18n';
import { TRACK_COLORS } from '../utils/tracks';
import { EmptyState } from './EmptyState';

interface ManhattanMapProps {
  jobs: JobListing[];
  activeTracks?: ActiveTracksPair;
  activeJobId?: string | null;
  t: Dictionary;
  onSelectJob: (jobId: string) => void;
  heightClass?: string;
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export const ManhattanMap: React.FC<ManhattanMapProps> = ({
  jobs,
  activeTracks = DEFAULT_ACTIVE_TRACKS,
  activeJobId,
  t,
  onSelectJob,
  heightClass = 'h-[560px]',
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const layerRef = useRef<L.LayerGroup | null>(null);
  const onSelectRef = useRef(onSelectJob);
  onSelectRef.current = onSelectJob;

  const nycJobs = useMemo(() => jobs.filter((j) => !isRemoteJob(j)), [jobs]);
  const remoteCount = jobs.length - nycJobs.length;

  const trackCounts = useMemo(() => {
    const counts: Record<JobTrack, number> = { hr: 0, pm: 0, eng: 0, design: 0 };
    for (const j of nycJobs) {
      counts[j.track] = (counts[j.track] ?? 0) + 1;
    }
    return counts;
  }, [nycJobs]);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center: [40.7385, -74.0055],
      zoom: 14,
      minZoom: 11,
      maxZoom: 17,
      zoomControl: true,
      scrollWheelZoom: true,
    });

    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 19,
    }).addTo(map);

    const layer = L.layerGroup().addTo(map);
    mapRef.current = map;
    layerRef.current = layer;

    const timer = window.setTimeout(() => map.invalidateSize(), 120);

    return () => {
      window.clearTimeout(timer);
      map.remove();
      mapRef.current = null;
      layerRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    const layer = layerRef.current;
    if (!map || !layer) return;

    layer.clearLayers();
    if (nycJobs.length === 0) return;

    const bounds = L.latLngBounds([]);
    const placed: Array<{ lat: number; lng: number }> = [];

    for (const job of nycJobs) {
      const isActive = job.id === activeJobId;
      const bg = isActive ? '#111827' : TRACK_COLORS[job.track];
      const shortLabel = `${t.tracksShort[job.track]} · ${job.neighborhood
        .replace(/^Google NYC · /i, '')
        .slice(0, 12)}`;

      let lat = job.lat;
      let lng = job.lng;
      const nearbyCount = placed.filter(
        (p) => Math.abs(p.lat - lat) < 0.0022 && Math.abs(p.lng - lng) < 0.004
      ).length;
      if (nearbyCount > 0) {
        const angle = nearbyCount * 2.1;
        lat += Math.sin(angle) * 0.0018;
        lng += Math.cos(angle) * 0.003;
      }
      placed.push({ lat, lng });

      const icon = L.divIcon({
        className: 'bg-transparent border-0',
        html: `<div class="job-map-pin ${isActive ? 'job-map-pin--active' : ''}" style="background-color:${bg};color:#FFFFFF;">${escapeHtml(shortLabel)}</div>`,
        iconSize: undefined,
        iconAnchor: [48, 12],
      });

      const marker = L.marker([lat, lng], {
        icon,
        zIndexOffset: isActive ? 500 : 0,
      });

      const popupEl = document.createElement('div');
      popupEl.className = 'min-w-[210px]';
      popupEl.innerHTML = `
        <div style="font-size:11px;color:var(--muted-foreground);margin-bottom:2px;">
          ${escapeHtml(t.tracks[job.track])} · ${escapeHtml(job.neighborhood)} · ${escapeHtml(t.workModes[job.workMode])}
        </div>
        <div style="font-family:'Plus Jakarta Sans',sans-serif;font-weight:600;font-size:13px;color:var(--foreground);margin-bottom:2px;">
          ${escapeHtml(job.title)}
        </div>
        <div style="font-size:12px;color:var(--muted-foreground);margin-bottom:8px;">
          ${escapeHtml(job.company)} · <span style="font-family:'IBM Plex Mono',monospace;font-size:11px;">${escapeHtml(job.salaryRange)}</span>
        </div>
        <button type="button" data-open-job="${escapeHtml(job.id)}" style="background:var(--primary);color:#FFFFFF;border:none;border-radius:6px;padding:6px 10px;font-size:12px;font-weight:500;cursor:pointer;width:100%;">
          ${escapeHtml(t.jobs.openJobWorkspace)}
        </button>
      `;

      const btn = popupEl.querySelector('button[data-open-job]');
      if (btn) {
        btn.addEventListener('click', () => onSelectRef.current(job.id));
      }

      marker.bindPopup(popupEl);
      marker.addTo(layer);
      bounds.extend([job.lat, job.lng]);
    }

    if (nycJobs.length === 1) {
      map.setView([nycJobs[0].lat, nycJobs[0].lng], 15, { animate: false });
    } else if (bounds.isValid()) {
      map.fitBounds(bounds, { padding: [44, 44], maxZoom: 15, animate: false });
    }

    window.setTimeout(() => map.invalidateSize(), 60);
  }, [nycJobs, activeJobId, t]);

  const legendItems: Array<{ track: JobTrack; label: string; color: string; count: number }> =
    activeTracks.map((tr) => ({
      track: tr,
      label: t.tracks[tr],
      color: TRACK_COLORS[tr],
      count: trackCounts[tr],
    }));

  return (
    <div className="relative overflow-hidden rounded-2xl border-2 border-border bg-muted shadow-[0_5px_0_var(--surface-ledge)]">
      <div className="relative">
        <div
          ref={containerRef}
          data-testid="manhattan-map"
          aria-label={t.jobs.interactiveMap}
          className={`w-full ${heightClass}`}
        />

        {nycJobs.length === 0 && (
          <div className="absolute inset-0 z-[450] flex items-center justify-center bg-background/75 p-4 backdrop-blur-xs">
            <EmptyState
              compact
              testId="map-empty-state"
              icon={<MapPinOff className="h-4 w-4" />}
              title={t.jobs.mapEmptyTitle}
              description={t.jobs.mapEmptyDesc}
              className="max-w-sm shadow-sm"
            />
          </div>
        )}

        <aside
          data-testid="map-legend"
          aria-label={t.jobs.mapLegend}
          className="pointer-events-auto absolute right-3 top-3 z-[400] min-w-[168px] rounded-lg border border-border/90 bg-card/92 p-3 shadow-md backdrop-blur-md"
        >
          <p className="mb-2 text-[11px] font-semibold tracking-wide text-foreground uppercase">
            {t.jobs.mapLegend}
          </p>
          <ul className="space-y-1.5 text-xs">
            {legendItems.map((item) => (
              <li key={item.track} className="flex items-center justify-between gap-3">
                <span className="inline-flex items-center gap-2 text-foreground/90">
                  <span
                    className="h-3 w-3 shrink-0 rounded-xs border border-white/80 shadow-2xs dark:border-black/40"
                    style={{ backgroundColor: item.color }}
                    aria-hidden="true"
                  />
                  <span>{item.label}</span>
                </span>
                <span className="font-mono text-[11px] tabular-nums text-muted-foreground">
                  {item.count}
                </span>
              </li>
            ))}
          </ul>
        </aside>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border bg-card px-3.5 py-2 text-xs text-muted-foreground">
        <span>
          <span className="font-mono tabular-nums text-foreground">{nycJobs.length}</span>{' '}
          {nycJobs.length === 1 ? t.jobs.pinInManhattan : t.jobs.pinsInManhattan}
          {remoteCount > 0 && (
            <>
              {' '}
              <span aria-hidden="true">·</span>{' '}
              <span className="text-foreground/85">{t.jobs.remoteRolesNote(remoteCount)}</span>
            </>
          )}
        </span>
        <div className="flex items-center gap-3 text-[11px] text-muted-foreground">
          {legendItems.map((item) => (
            <span key={item.track} className="inline-flex items-center gap-1.5">
              <span
                className="h-2.5 w-2.5 rounded-xs"
                style={{ backgroundColor: item.color }}
                aria-hidden="true"
              />
              {t.tracksShort[item.track]}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
};
