import { Component, type ReactNode } from 'react'
import { isRouteErrorResponse, useRouteError } from 'react-router-dom'
import { Button } from '@/components/ui/button'

type ErrorFallbackProps = {
  message: string
}

function ErrorFallback({ message }: ErrorFallbackProps) {
  return (
    <section role="alert" className="flex flex-col items-start gap-3 p-8">
      <h1 className="text-2xl">Something went wrong</h1>
      <p className="text-muted-foreground">{message}</p>
      <Button asChild variant="outline">
        <a href="/courses">Back to courses</a>
      </Button>
    </section>
  )
}

type ErrorBoundaryProps = {
  children: ReactNode
}

type ErrorBoundaryState = {
  error: Error | null
}

/** Catches render errors outside the router so the app never unmounts silently. */
export class ErrorBoundary extends Component<
  ErrorBoundaryProps,
  ErrorBoundaryState
> {
  state: ErrorBoundaryState = { error: null }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { error }
  }

  render() {
    if (this.state.error) {
      return <ErrorFallback message={this.state.error.message} />
    }
    return this.props.children
  }
}

/** Router-level boundary for render and navigation errors. */
export function RouteErrorPage() {
  const error = useRouteError()
  const message = isRouteErrorResponse(error)
    ? `${error.status} ${error.statusText}`
    : error instanceof Error
      ? error.message
      : 'An unexpected error occurred.'

  return <ErrorFallback message={message} />
}
