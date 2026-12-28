export type Slice = {
  key: string;
  label: string;
  value: number;
  color: string;
};

const GAP = 0.6;

// Drawn for the eyes only: the list beside it says the same in words.
export function DonutRing({
  slices,
  whole,
  active,
  onHover,
  onSelect,
}: {
  slices: Slice[];
  whole: number;
  active: string | null;
  onHover: (key: string | null) => void;
  onSelect: (key: string) => void;
}) {
  const drawn = slices.filter((slice) => slice.value > 0);

  return (
    <svg
      aria-hidden="true"
      className="size-full -rotate-90"
      viewBox="0 0 200 200"
    >
      {drawn.map((slice, index) => {
        const start = drawn
          .slice(0, index)
          .reduce((sum, before) => sum + (before.value / whole) * 100, 0);
        const length = (slice.value / whole) * 100;
        const gap = drawn.length > 1 ? GAP : 0;

        return (
          <circle
            className="cursor-pointer transition-[stroke-width,opacity] duration-150 motion-reduce:transition-none"
            cx="100"
            cy="100"
            data-slice={slice.key}
            fill="none"
            key={slice.key}
            onClick={() => onSelect(slice.key)}
            onPointerEnter={() => onHover(slice.key)}
            onPointerLeave={() => onHover(null)}
            opacity={active && active !== slice.key ? 0.3 : 1}
            pathLength={100}
            r="82"
            stroke={slice.color}
            // A sliver is still drawn thick enough to be seen.
            strokeDasharray={`${Math.max(length - gap, 0.4)} 100`}
            strokeDashoffset={-start}
            strokeWidth={active === slice.key ? 32 : 24}
          />
        );
      })}
    </svg>
  );
}
