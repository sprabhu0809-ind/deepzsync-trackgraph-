import { useQuery } from "@tanstack/react-query";
import { CloudSun, Droplets, Thermometer, Wind } from "lucide-react";
import { getWeather, isWeatherShift } from "@/services/weatherService";
import type { TransitStop, WeatherShift } from "@/services/transitSeed";

function Card({
  title,
  lat,
  lng,
  compare,
}: {
  title: string;
  lat: number;
  lng: number;
  compare?: WeatherShift | null;
}) {
  const q = useQuery({
    queryKey: ["weather", lat.toFixed(1), lng.toFixed(1)],
    queryFn: () => getWeather(lat, lng),
    staleTime: 10 * 60_000,
    retry: 1,
  });
  if (q.isPending) return <div className="h-28 animate-pulse rounded-xl bg-muted" />;
  if (q.isError)
    return (
      <div className="rounded-xl border bg-card p-3 text-xs text-muted-foreground">
        {title}: live weather unavailable right now.
      </div>
    );
  const w = q.data;
  const shifted = compare ? isWeatherShift(compare, w) : false;
  return (
    <div className="rounded-xl border bg-card p-3">
      <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
        {title}
      </p>
      <p className="mt-1 flex items-center gap-2 text-lg font-bold">
        <CloudSun className="size-5 text-primary" /> {w.tempC}°C · {w.condition}
      </p>
      <div className="mt-2 flex flex-wrap gap-3 text-xs text-muted-foreground">
        <span className="flex items-center gap-1">
          <Droplets className="size-3.5" />
          {w.humidity}%
        </span>
        <span className="flex items-center gap-1">
          <Wind className="size-3.5" />
          {w.wind} km/h
        </span>
        <span className="flex items-center gap-1">
          <Thermometer className="size-3.5" />
          Rain {w.rainProb}%
        </span>
      </div>
      {compare && (
        <p
          className={`mt-2 rounded-md px-2 py-1 text-[11px] font-medium ${shifted ? "bg-accent text-accent-foreground" : "bg-muted text-muted-foreground"}`}
        >
          {shifted
            ? `Weather changed since last checkpoint (${compare.condition}, ${compare.tempC}°C)`
            : "No significant change since last checkpoint"}
        </p>
      )}
      <p className="mt-1 text-[10px] text-muted-foreground">Live · {w.source}</p>
    </div>
  );
}

export function LiveWeather({
  lorry,
  destination,
  lastCheckpoint,
}: {
  lorry: { lat: number; lng: number };
  destination: TransitStop | null;
  lastCheckpoint: WeatherShift | null;
}) {
  return (
    <div className="mt-4 grid gap-3 sm:grid-cols-2">
      <Card title="At lorry now" lat={lorry.lat} lng={lorry.lng} compare={lastCheckpoint} />
      {destination && (
        <Card
          title={`Destination · ${destination.name}`}
          lat={destination.lat}
          lng={destination.lng}
        />
      )}
    </div>
  );
}
