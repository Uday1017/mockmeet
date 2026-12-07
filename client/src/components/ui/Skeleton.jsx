// Shimmering placeholders shown while data loads.
export const Skeleton = ({ className = "" }) => <div className={`skeleton ${className}`} aria-hidden="true" />;

export const SkeletonRow = () => (
  <div className="p-4 rounded-lg border border-line bg-surface flex items-center gap-3">
    <Skeleton className="w-10 h-10 rounded-full" />
    <div className="flex-1 space-y-2">
      <Skeleton className="h-3.5 w-1/3" />
      <Skeleton className="h-3 w-1/2" />
    </div>
    <Skeleton className="h-8 w-20" />
  </div>
);

export const SkeletonCard = () => (
  <div className="p-5 rounded-xl border border-line bg-surface space-y-4">
    <div className="flex items-center gap-3">
      <Skeleton className="w-11 h-11 rounded-full" />
      <div className="flex-1 space-y-2">
        <Skeleton className="h-3.5 w-2/5" />
        <Skeleton className="h-3 w-1/4" />
      </div>
      <Skeleton className="h-5 w-16 rounded-full" />
    </div>
    <Skeleton className="h-12 w-full" />
    <div className="flex gap-2">
      <Skeleton className="h-6 w-16 rounded-full" />
      <Skeleton className="h-6 w-20 rounded-full" />
      <Skeleton className="h-6 w-14 rounded-full" />
    </div>
    <Skeleton className="h-10 w-full" />
  </div>
);

export const SkeletonList = ({ count = 3, variant = "row" }) => (
  <div className={variant === "card" ? "grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5" : "space-y-3"} role="status">
    <span className="sr-only">Loading</span>
    {Array.from({ length: count }).map((_, i) =>
      variant === "card" ? <SkeletonCard key={i} /> : <SkeletonRow key={i} />
    )}
  </div>
);

export default Skeleton;
