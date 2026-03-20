export default function Loading() {
  return (
    <div className="h-screen bg-canvas flex items-center justify-center">
      <div className="flex flex-col items-center gap-4">
        <div className="w-10 h-10 border-2 border-accent/30 border-t-accent rounded-full animate-spin" />
        <p className="text-text-secondary text-sm">Loading project...</p>
      </div>
    </div>
  )
}
