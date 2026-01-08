export default function Skeleton({ height = 20 }: { height?: number }) {
  return (
    <div className="animate-pulse bg-zinc-800 rounded" style={{ height }} />
  );
}
