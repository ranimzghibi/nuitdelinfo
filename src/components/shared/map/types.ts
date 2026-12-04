export type MapMarker = {
  id: string;
  lat: number;
  lng: number;
  label: string;
  detail?: string;
  href?: string;
  tone?: "aqua" | "coral" | "sun" | "sand";
  active?: boolean;
};

export type MapViewProps = {
  markers: MapMarker[];
  center?: { lat: number; lng: number };
  zoom?: number;
  onPick?: (lat: number, lng: number) => void;
  className?: string;
};
