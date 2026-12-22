'use client';

import { useEffect, useRef } from 'react';
import 'leaflet/dist/leaflet.css';
import type { Map as LMap, LayerGroup } from 'leaflet';
import type { Place } from '@/lib/places';

/** Map of the places in the list, with the selected one highlighted. */
export default function PlacesMap({
  center, places, selected, onSelect,
}: {
  center: { lat: number; lon: number };
  places: Place[];
  selected: string | null;
  onSelect: (id: string) => void;
}) {
  const el = useRef<HTMLDivElement>(null);
  const map = useRef<LMap | null>(null);
  const layer = useRef<LayerGroup | null>(null);
  const L = useRef<typeof import('leaflet') | null>(null);

  useEffect(() => {
    let cancelled = false;
    import('leaflet').then((leaflet) => {
      if (cancelled || !el.current || map.current) return;
      L.current = leaflet;
      map.current = leaflet.map(el.current, { scrollWheelZoom: false, zoomControl: true }).setView([center.lat, center.lon], 13);
      leaflet.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 19,
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
      }).addTo(map.current);
      // The map can start hidden (phone list view): redraw it when it gets a size.
      const ro = new ResizeObserver(() => {
        if (!el.current?.offsetWidth) return;
        map.current?.invalidateSize();
        fitted.current = null;
        draw();
      });
      ro.observe(el.current);
      layer.current = leaflet.layerGroup().addTo(map.current);
      draw();
    });
    return () => { cancelled = true; map.current?.remove(); map.current = null; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => { map.current?.setView([center.lat, center.lon], 13); }, [center.lat, center.lon]);
  useEffect(() => { draw(); }); // places or selection changed

  function draw() {
    const leaflet = L.current;
    if (!leaflet || !map.current || !layer.current || !el.current?.offsetWidth) return;
    layer.current.clearLayers();
    const bounds: [number, number][] = [];
    places.slice(0, 120).forEach((p, i) => {
      const on = p.id === selected;
      const icon = leaflet.divIcon({
        className: '',
        html: `<div class="tn-pin${on ? ' tn-pin-on' : ''}">${i + 1}</div>`,
        iconSize: [28, 28],
        iconAnchor: [14, 14],
      });
      leaflet.marker([p.lat, p.lon], { icon, zIndexOffset: on ? 1000 : 0, title: p.name })
        .on('click', () => onSelect(p.id))
        .addTo(layer.current!);
      bounds.push([p.lat, p.lon]);
    });
    const sel = places.find((p) => p.id === selected);
    if (sel) map.current.panTo([sel.lat, sel.lon]);
    else if (bounds.length > 1 && fitted.current !== places) {
      map.current.fitBounds(bounds, { padding: [30, 30], maxZoom: 15 });
      fitted.current = places;
    }
  }
  const fitted = useRef<Place[] | null>(null);

  return <div ref={el} className="h-full w-full" aria-label="Map of the places" />;
}
