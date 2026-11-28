"use client";

import L from "leaflet";
import { useEffect, useMemo } from "react";
import { MapContainer, Marker, TileLayer, useMap, useMapEvents } from "react-leaflet";

interface LocationPickerInnerProps {
  lat: number;
  lng: number;
  interactive?: boolean;
  onChange?: (lat: number, lng: number) => void;
  heightClass?: string;
}

function RecenterMap({ lat, lng }: { lat: number; lng: number }) {
  const map = useMap();
  useEffect(() => {
    map.setView([lat, lng], map.getZoom(), { animate: true });
  }, [lat, lng, map]);
  return null;
}

function ClickHandler({
  interactive,
  onChange,
}: {
  interactive: boolean;
  onChange?: (lat: number, lng: number) => void;
}) {
  useMapEvents({
    click(e) {
      if (interactive && onChange) {
        onChange(
          Number(e.latlng.lat.toFixed(6)),
          Number(e.latlng.lng.toFixed(6))
        );
      }
    },
  });
  return null;
}

export default function LocationPickerInner({
  lat,
  lng,
  interactive = true,
  onChange,
  heightClass = "h-52",
}: LocationPickerInnerProps) {
  const pinIcon = useMemo(
    () =>
      L.divIcon({
        className: "telltown-map-pin",
        html: `<div style="width:24px;height:24px;border-radius:9999px;background:#D9381E;border:3px solid #FFFFFF;box-shadow:0 2px 8px rgba(18,20,23,0.38);"></div>`,
        iconSize: [24, 24],
        iconAnchor: [12, 12],
      }),
    []
  );

  return (
    <div
      className={`w-full overflow-hidden rounded-xl border border-border-civic ${heightClass}`}
    >
      <MapContainer
        center={[lat, lng]}
        zoom={15}
        scrollWheelZoom={false}
        className="h-full w-full"
      >
        <TileLayer
          attribution="&copy; OpenStreetMap contributors"
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <RecenterMap lat={lat} lng={lng} />
        <ClickHandler interactive={interactive} onChange={onChange} />
        <Marker
          position={[lat, lng]}
          icon={pinIcon}
          draggable={interactive}
          eventHandlers={
            interactive && onChange
              ? {
                  dragend: (event) => {
                    const marker = event.target as L.Marker;
                    const pos = marker.getLatLng();
                    onChange(
                      Number(pos.lat.toFixed(6)),
                      Number(pos.lng.toFixed(6))
                    );
                  },
                }
              : undefined
          }
        />
      </MapContainer>
    </div>
  );
}
