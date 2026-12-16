export default function RoomsLoading() {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
      {Array.from({ length: 6 }).map((_, i) => (
        <div key={i} className="bg-charcoal-900 border border-charcoal-800 rounded-xl overflow-hidden">
          <div className="aspect-[4/3] bg-charcoal-800 animate-pulse" />
          <div className="p-5 space-y-3">
            <div className="h-5 bg-charcoal-800 rounded animate-pulse w-2/3" />
            <div className="h-4 bg-charcoal-800 rounded animate-pulse w-full" />
            <div className="h-4 bg-charcoal-800 rounded animate-pulse w-1/2" />
          </div>
        </div>
      ))}
    </div>
  );
}
