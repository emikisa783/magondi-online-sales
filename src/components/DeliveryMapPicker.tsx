import React, { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import { Crosshair, ExternalLink, MapPin, Search } from 'lucide-react';
import { DeliveryLocation } from '../types';

interface DeliveryMapPickerProps {
  value: DeliveryLocation | null;
  onChange: (loc: DeliveryLocation) => void;
}

const BUSIA_CENTER: [number, number] = [0.4608, 34.0922];

const createPinIcon = () =>
  L.divIcon({
    className: 'magondi-map-pin',
    html: `<div style="width:28px;height:28px;border-radius:9999px;background:#16a34a;border:3px solid #ffffff;box-shadow:0 4px 12px rgba(15,23,42,0.4);display:flex;align-items:center;justify-content:center;"><div style="width:8px;height:8px;border-radius:9999px;background:#ffffff;"></div></div>`,
    iconSize: [28, 28],
    iconAnchor: [14, 14],
  });

export const DeliveryMapPicker: React.FC<DeliveryMapPickerProps> = ({ value, onChange }) => {
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markerRef = useRef<L.Marker | null>(null);

  const [query, setQuery] = useState('');
  const [locating, setLocating] = useState(false);
  const [searching, setSearching] = useState(false);
  const [gpsError, setGpsError] = useState('');

  const emitLocation = (lat: number, lng: number, label: string) => {
    const roundedLat = Number(lat.toFixed(6));
    const roundedLng = Number(lng.toFixed(6));
    onChange({
      lat: roundedLat,
      lng: roundedLng,
      label,
      mapUrl: `https://www.google.com/maps?q=${roundedLat},${roundedLng}`,
    });
  };

  useEffect(() => {
    if (!mapContainerRef.current || mapRef.current) return;

    const initialCoords: [number, number] = value
      ? [value.lat, value.lng]
      : BUSIA_CENTER;

    const map = L.map(mapContainerRef.current, {
      center: initialCoords,
      zoom: 13,
      zoomControl: true,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap',
      maxZoom: 19,
    }).addTo(map);

    const marker = L.marker(initialCoords, {
      draggable: true,
      icon: createPinIcon(),
    }).addTo(map);

    marker.on('dragend', () => {
      const pos = marker.getLatLng();
      emitLocation(pos.lat, pos.lng, `Pinned Location (${pos.lat.toFixed(4)}, ${pos.lng.toFixed(4)})`);
    });

    map.on('click', (e: L.LeafletMouseEvent) => {
      marker.setLatLng(e.latlng);
      emitLocation(
        e.latlng.lat,
        e.latlng.lng,
        `Pinned Location (${e.latlng.lat.toFixed(4)}, ${e.latlng.lng.toFixed(4)})`
      );
    });

    mapRef.current = map;
    markerRef.current = marker;

    setTimeout(() => map.invalidateSize(), 200);

    return () => {
      map.remove();
      mapRef.current = null;
      markerRef.current = null;
    };
  }, []);

  const movePin = (lat: number, lng: number, label: string, zoom = 16) => {
    if (mapRef.current && markerRef.current) {
      markerRef.current.setLatLng([lat, lng]);
      mapRef.current.setView([lat, lng], zoom, { animate: true });
    }
    emitLocation(lat, lng, label);
  };

  const handleUseLiveGps = () => {
    setGpsError('');
    if (!navigator.geolocation) {
      setGpsError('GPS is not supported on this browser.');
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocating(false);
        movePin(pos.coords.latitude, pos.coords.longitude, 'Live GPS Location');
      },
      (err) => {
        setLocating(false);
        setGpsError(
          err.code === 1
            ? 'Location permission denied. Tap the map to drop a pin instead.'
            : 'Could not detect GPS signal. Tap the map to pick your spot.'
        );
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const handleSearchArea = async () => {
    if (!query.trim()) return;
    setSearching(true);
    setGpsError('');
    try {
      const res = await fetch(
        `https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${encodeURIComponent(
          query.trim() + ', Busia, Uganda'
        )}`
      );
      const data = (await res.json()) as { lat: string; lon: string; display_name: string }[];
      if (data.length > 0) {
        const hit = data[0];
        movePin(
          parseFloat(hit.lat),
          parseFloat(hit.lon),
          hit.display_name.split(',').slice(0, 2).join(', '),
          15
        );
      } else {
        setGpsError('Place not found. Try a nearby landmark or tap directly on the map.');
      }
    } catch {
      setGpsError('Map search unavailable right now. Tap the map to drop a pin.');
    } finally {
      setSearching(false);
    }
  };

  return (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-semibold text-slate-700 flex items-center gap-1">
          <MapPin className="w-3.5 h-3.5 text-emerald-700" />
          Pin Delivery Location
        </span>
        <button
          type="button"
          onClick={handleUseLiveGps}
          disabled={locating}
          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl neu-btn text-[11px] font-semibold text-emerald-800 cursor-pointer"
        >
          <Crosshair className="w-3.5 h-3.5" />
          {locating ? 'Locating...' : 'Use Live GPS'}
        </button>
      </div>

      {/* Area Search */}
      <div className="flex gap-1.5">
        <div className="relative flex-1">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                handleSearchArea();
              }
            }}
            placeholder="Search Busia area (e.g. Majanji, Dabani, Sofia)..."
            className="w-full pl-8 pr-3 py-2 neu-inset text-base sm:text-xs focus:outline-none"
          />
        </div>
        <button
          type="button"
          onClick={handleSearchArea}
          disabled={searching}
          className="px-3 py-2 rounded-xl neu-btn text-xs font-semibold text-slate-700 cursor-pointer shrink-0"
        >
          {searching ? '...' : 'Find'}
        </button>
      </div>

      {gpsError && (
        <div className="text-[11px] text-amber-700 bg-amber-50 px-2.5 py-1.5 rounded-lg">
          {gpsError}
        </div>
      )}

      {/* Interactive Map */}
      <div className="neu-inset p-1 rounded-2xl overflow-hidden">
        <div ref={mapContainerRef} className="w-full h-44 rounded-xl z-0" />
      </div>

      {value ? (
        <div className="flex items-center justify-between gap-2 text-[11px] bg-emerald-50 text-emerald-900 px-3 py-2 rounded-xl">
          <span className="truncate font-medium">
            Pinned: {value.label}
          </span>
          <a
            href={value.mapUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 font-bold text-emerald-700 hover:underline shrink-0"
          >
            Preview <ExternalLink className="w-3 h-3" />
          </a>
        </div>
      ) : (
        <p className="text-[11px] text-slate-500">
          Tap anywhere on the map, drag the green pin, or click <strong>Use Live GPS</strong> so the rider gets your exact map link on WhatsApp.
        </p>
      )}
    </div>
  );
};
