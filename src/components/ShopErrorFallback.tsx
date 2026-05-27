import './ShopErrorFallback.css'

export function ShopErrorFallback() {
  return (
    <div className="error-fallback">
      <h2>Something went wrong</h2>
      <p>We&apos;ve logged this to Sentry. Try refreshing the page.</p>
      <button type="button" onClick={() => window.location.reload()}>
        Reload
      </button>
    </div>
  )
}
