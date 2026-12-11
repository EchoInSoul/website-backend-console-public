import { createFileRoute } from '@tanstack/react-router'

export const Route = createFileRoute('/')({ component: Home })

function Home() {
  return (
    <main className="flex min-h-screen items-center justify-center p-8">
      <div className="text-center">
        <h1 className="text-3xl font-semibold tracking-tight">Console</h1>
        <p className="text-muted-foreground mt-2 text-sm">
          Engineering foundation is ready.
        </p>
      </div>
    </main>
  )
}
