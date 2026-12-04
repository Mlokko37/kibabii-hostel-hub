'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { CircleMarker, MapContainer, Popup, TileLayer, useMap } from 'react-leaflet';
import type { LatLngExpression } from 'leaflet';
import type { Hostel } from '@/types';
import { formatCurrency } from '@/lib/utils';
import { isHostelInfoStale } from '@/lib/hostels';
import { HOSTEL_TENANT_TYPE_LABELS } from '@/lib/hostels';

const kibabiiCenter: LatLngExpression = [0.5683, 34.5573];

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
  const locatedHostels = hostels.filter(
    (hostel) => hostel.latitude !== null && hostel.longitude !== null,
  );

  return (
    <section className="mb-6 overflow-hidden rounded-lg border border-slate-200 bg-white">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-4 py-3">
        <div>
          <h2 className="text-sm font-bold text-slate-900">Hostels near Kibabii University</h2>
          <p className="mt-1 text-[10px] text-slate-500">
            Select a marker to see hostel details and contact information.
          </p>
        </div>
        <span className="text-[10px] text-slate-500">
          {locatedHostels.length} mapped {locatedHostels.length === 1 ? 'hostel' : 'hostels'}
        </span>
      </div>
      <MapContainer center={kibabiiCenter} zoom={14} scrollWheelZoom className="h-[420px] w-full">
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <FitHostels hostels={locatedHostels} />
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
