'use client';

import 'maplibre-gl/dist/maplibre-gl.css';
import { circleRing } from '@scorns/domain/delivery';
import type { DeliveryArea, GeoPoint } from '@scorns/shared/delivery';
import { Layer, type MapRef, Map as MapView, Marker, Source } from '@vis.gl/react-maplibre';
import { MapPin, Store } from 'lucide-react';
import * as maplibregl from 'maplibre-gl';
import { useTranslations } from 'next-intl';
import { useEffect, useMemo, useRef, useState } from 'react';
import { type Theme, watchTheme } from '@/utils/theme';

// The bundler has to be told where MapLibre's background worker lives.
maplibregl.setWorkerUrl(
  new URL('maplibre-gl/dist/maplibre-gl-worker.mjs', import.meta.url).toString(),
);

// Free OpenStreetMap tiles from OpenFreeMap: no key, no account.
const STYLE: Record<Theme, string> = {
  light: 'https://tiles.openfreemap.org/styles/liberty',
  dark: 'https://tiles.openfreemap.org/styles/dark',
};
// Map layers are drawn on a canvas and cannot read CSS variables, so these follow the theme by hand.
const RING: Record<Theme, string> = { light: '#8a4b2a', dark: '#f2c79a' };

/** The shop, its delivery rings and the customer's pin. Tap the map or drag the pin to move it. */
export default function DeliveryMap({
  area,
  point,
  onPick,
}: {
  area: DeliveryArea;
  point: GeoPoint | null;
  onPick: (point: GeoPoint) => void;
}) {
  const t = useTranslations('cart.delivery');
  const map = useRef<MapRef>(null);
  const [theme, setTheme] = useState<Theme>('light');
  useEffect(() => watchTheme(setTheme), []);

  const rings = useMemo(
    () => ({
      type: 'FeatureCollection' as const,
      features: area.zones.map((zone) => ({
        type: 'Feature' as const,
        properties: {},
        geometry: { type: 'Polygon' as const, coordinates: [circleRing(area.shop, zone.toKm)] },
      })),
    }),
    [area],
  );

  // Glide to the pin, so the customer sees where it landed.
  useEffect(() => {
    if (!point) return;
    const current = map.current;
    if (!current) return;
    current.flyTo({
      center: [point.lng, point.lat],
      zoom: Math.max(current.getZoom(), 13),
      duration: 900,
    });
  }, [point]);

  return (
    <div className="h-80 overflow-hidden rounded-md border" data-testid="delivery-map">
      <MapView
        ref={map}
        mapLib={maplibregl}
        mapStyle={STYLE[theme]}
        initialViewState={{ latitude: area.shop.lat, longitude: area.shop.lng, zoom: 11 }}
        cursor="crosshair"
        onClick={(event) => onPick({ lat: event.lngLat.lat, lng: event.lngLat.lng })}
        style={{ width: '100%', height: '100%' }}
      >
        <Source id="rings" type="geojson" data={rings}>
          <Layer
            id="ring-fill"
            type="fill"
            paint={{ 'fill-color': RING[theme], 'fill-opacity': 0.06 }}
          />
          <Layer
            id="ring-line"
            type="line"
            paint={{ 'line-color': RING[theme], 'line-width': 2, 'line-dasharray': [2, 2] }}
          />
        </Source>
        <Marker latitude={area.shop.lat} longitude={area.shop.lng}>
          <span
            role="img"
            aria-label={t('shop')}
            className="flex size-8 items-center justify-center rounded-full border-2 bg-card text-foreground shadow"
          >
            <Store className="size-4" />
          </span>
        </Marker>
        {point && (
          <Marker
            latitude={point.lat}
            longitude={point.lng}
            anchor="bottom"
            draggable
            onDragEnd={(event) => onPick({ lat: event.lngLat.lat, lng: event.lngLat.lng })}
          >
            <MapPin
              aria-label={t('yourPin')}
              className="size-10 cursor-grab fill-primary text-primary-foreground drop-shadow"
            />
          </Marker>
        )}
      </MapView>
    </div>
  );
}
