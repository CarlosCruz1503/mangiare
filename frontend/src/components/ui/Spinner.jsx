export function Spinner({ className = '' }) {
  return (
    <div className={`flex flex-col items-center gap-3 py-12 text-gray-400 ${className}`}>
      <div className="spinner" />
      <p className="text-sm">Cargando...</p>
    </div>
  )
}

export function SkeletonCard() {
  return (
    <div className="rounded-xl overflow-hidden border border-gray-100 animate-pulse">
      <div className="bg-gray-200 aspect-video" />
      <div className="p-5 space-y-3">
        <div className="flex justify-between">
          <div className="h-4 bg-gray-200 rounded w-1/2" />
          <div className="h-4 bg-gray-200 rounded w-16" />
        </div>
        <div className="h-3 bg-gray-100 rounded w-3/4" />
        <div className="h-3 bg-gray-100 rounded w-2/3" />
      </div>
    </div>
  )
}
