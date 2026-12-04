/** Ranked horizontal bars: one hue (magnitude), labels and values as text, thin rounded marks. */
export function BarList({
  title,
  items,
  unit,
}: {
  title: string;
  items: Array<{ key: string; label: string; value: number; detail?: string }>;
  unit: string;
}) {
  const max = Math.max(1, ...items.map((i) => i.value));
  return (
    <figure className="flex flex-col gap-3">
      <figcaption className="text-sm font-semibold">{title}</figcaption>
      {items.length === 0 ? (
        <p className="text-sm text-muted">No data yet.</p>
      ) : (
        <ul className="flex flex-col gap-2.5">
          {items.map((item) => (
            <li key={item.key} className="group" title={`${item.label}: ${item.value} ${unit}${item.detail ? ` (${item.detail})` : ""}`}>
              <div className="mb-1 flex items-baseline justify-between gap-3 text-xs">
                <span className="truncate text-ink">{item.label}</span>
                <span className="shrink-0 tabular-nums text-muted group-hover:text-ink">
                  {item.value}
                  <span className="sr-only"> {unit}</span>
                  {item.detail && <span className="ml-1 text-muted">· {item.detail}</span>}
                </span>
              </div>
              <div className="h-2 rounded-full bg-paper">
                <div className="h-2 rounded-full bg-[#2BB5A7] transition-[filter] group-hover:brightness-125" style={{ width: `${(item.value / max) * 100}%` }} />
              </div>
            </li>
          ))}
        </ul>
      )}
    </figure>
  );
}
