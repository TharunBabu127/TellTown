"use client";

import dynamic from "next/dynamic";

const LocationPickerInner = dynamic(() => import("./LocationPickerInner"), {
  ssr: false,
  loading: () => (
    <div className="flex h-52 w-full items-center justify-center rounded-xl border border-border-civic bg-neutral-100 text-xs font-medium text-ink-secondary">
      Loading OpenStreetMap view...
    </div>
  ),
});

export interface LocationPickerProps {
  lat: number;
  lng: number;
  interactive?: boolean;
  onChange?: (lat: number, lng: number) => void;
  heightClass?: string;
}

export function LocationPicker(props: LocationPickerProps) {
  return <LocationPickerInner {...props} />;
}
