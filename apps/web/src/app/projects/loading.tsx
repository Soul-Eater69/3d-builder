export default function Loading() {
  return (
    <div className="min-h-screen bg-canvas">
      <div className="border-b border-panel-border h-16" />
      <div className="max-w-7xl mx-auto px-6 py-10">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className="h-52 rounded-xl skeleton" />
          ))}
        </div>
      </div>
    </div>
  )
}
