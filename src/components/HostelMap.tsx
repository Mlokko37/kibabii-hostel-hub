'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { CircleMarker, MapContainer, Popup, TileLayer, useMap } from 'react-leaflet';
import type { LatLngExpression, Map as LeafletMap } from 'leaflet';
import type { Hostel } from '@/types';
import { formatCurrency } from '@/lib/utils';
import { isHostelInfoStale } from '@/lib/hostels';
import { HOSTEL_TENANT_TYPE_LABELS } from '@/lib/hostels';

const kibabiiCenter: LatLngExpression = [0.5683, 34.5573];

function MapReady({ onReady }: { onReady: (map: LeafletMap) => void }) {
  const map = useMap();

  useEffect(() => onReady(map), [map, onReady]);

  return null;
}

function FitHostels({ hostels }: { hostels: Hostel[] }) {
  const map = useMap();

  useEffect(() => {
    const located = hostels.filter(
      (hostel) => hostel.latitude !== null && hostel.longitude !== null,
    );

    if (located.length === 1) {
      map.setView([located[0].latitude!, located[0].longitude!], 15);
    } else if (located.length > 1) {
      map.fitBounds(located.map((hostel) => [hostel.latitude!, hostel.longitude!]), {
        padding: [36, 36],
        maxZoom: 15,
      });
    }
  }, [hostels, map]);

  return null;
}

export default function HostelMap({ hostels }: { hostels: Hostel[] }) {
  const [map, setMap] = useState<LeafletMap | null>(null);
  const [userLocation, setUserLocation] = useState<[number, number] | null>(null);
  const [locationError, setLocationError] = useState<string | null>(null);
  const [locating, setLocating] = useState(false);
  const locatedHostels = hostels.filter(
    (hostel) => hostel.latitude !== null && hostel.longitude !== null,
  );

  const locateUser = () => {
    if (!navigator.geolocation) {
      setLocationError('Location is not available in this browser.');
      return;
    }

    setLocationError(null);
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        const location: [number, number] = [coords.latitude, coords.longitude];
        setUserLocation(location);
        map?.flyTo(location, 16, { duration: 1 });
        setLocating(false);
      },
      (error) => {
        setLocationError(
          error.code === error.PERMISSION_DENIED
            ? 'Allow location access in your browser to show your position on the map.'
            : 'Unable to find your location. Please try again.',
        );
        setLocating(false);
      },
      { enableHighAccuracy: true, timeout: 15000 },
    );
  };

  const getDirectionsUrl = (hostel: Hostel) => {
    const directions = new URLSearchParams({
      api: '1',
      destination: `${hostel.latitude},${hostel.longitude}`,
      travelmode: 'walking',
    });
    if (userLocation) directions.set('origin', `${userLocation[0]},${userLocation[1]}`);
    return `https://www.google.com/maps/dir/?${directions.toString()}`;
  };

  return (
    <section className="mb-6 overflow-hidden rounded-lg border border-slate-200 bg-white">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-4 py-3">
        <div>
          <h2 className="text-sm font-bold text-slate-900">Hostels near Kibabii University</h2>
          <p className="mt-1 text-[10px] text-slate-500">
            Show your location, select a hostel, and open directions to it.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-[10px] text-slate-500">
            {locatedHostels.length} mapped {locatedHostels.length === 1 ? 'hostel' : 'hostels'}
          </span>
          <button
            type="button"
            onClick={locateUser}
            disabled={locating}
            className="rounded-md bg-blue-600 px-3 py-2 text-[10px] font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
          >
            {locating ? 'Finding location…' : userLocation ? 'Update my location' : 'Show my location'}
          </button>
        </div>
      </div>
      {locationError && <p role="alert" className="px-4 pt-2 text-[10px] text-rose-700">{locationError}</p>}
      <MapContainer center={kibabiiCenter} zoom={14} scrollWheelZoom className="h-[420px] w-full">
        <MapReady onReady={setMap} />
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <FitHostels hostels={locatedHostels} />
        {userLocation && (
          <CircleMarker
            center={userLocation}
            radius={8}
            pathOptions={{ color: '#ffffff', fillColor: '#2563eb', fillOpacity: 1, weight: 3 }}
          >
            <Popup>Your current location</Popup>
          </CircleMarker>
        )}
        {locatedHostels.map((hostel) => (
          <CircleMarker
            key={hostel.id}
            center={[hostel.latitude!, hostel.longitude!]}
            radius={9}
            pathOptions={{
              color: '#1d4ed8',
              fillColor: hostel.vacancy_status === 'available' ? '#10b981' : '#f43f5e',
              fillOpacity: 0.9,
              weight: 2,
            }}
          >
            <Popup>
              <div className="w-56 space-y-2">
                {hostel.photos?.[0] && (
                  <img
                    src={hostel.photos[0]}
                    alt={`${hostel.name} hostel`}
                    className="h-28 w-full rounded object-cover"
                  />
                )}
                <h3 className="font-semibold">{hostel.name}</h3>
                <p className="text-sm">{hostel.address}</p>
                <p className="text-sm">
                  {formatCurrency(hostel.price_min)} – {formatCurrency(hostel.price_max)}
                </p>
                <p className="text-sm">
                  {hostel.vacancy_status === 'available'
                    ? `${hostel.vacancy_count} vacancies`
                    : 'Currently full'}
                </p>
                <p className="text-sm">
                  Accepts: {(hostel.tenant_types || ['student']).map((type) => HOSTEL_TENANT_TYPE_LABELS[type]).join(', ')}
                </p>
                {isHostelInfoStale(hostel.last_updated) && (
                  <p className="text-sm font-medium text-amber-800">
                    Listing not confirmed in 30 days
                  </p>
                )}
                {hostel.caretaker_phone && (
                  <a className="block text-sm text-blue-700" href={`tel:${hostel.caretaker_phone}`}>
                    Call {hostel.caretaker_name || 'caretaker'}: {hostel.caretaker_phone}
                  </a>
                )}
                <Link className="block text-sm font-semibold text-blue-700" href={`/hostels/${hostel.id}`}>
                  View hostel details
                </Link>
                <a
                  className="block text-sm font-semibold text-emerald-700"
                  href={getDirectionsUrl(hostel)}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Get directions
                </a>
              </div>
            </Popup>
          </CircleMarker>
        ))}
      </MapContainer>
      {locatedHostels.length < hostels.length && (
        <p className="border-t border-slate-100 px-4 py-2 text-[10px] text-slate-500">
          Some listings need coordinates before they can appear on the map. Ask their caretaker to update the location.
        </p>
      )}
    </section>
  );
}
