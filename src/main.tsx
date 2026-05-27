import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import * as Sentry from '@sentry/react'
import { BrowserRouter } from 'react-router-dom'
import App from './App'
import { PackSummaryProvider } from './context/PackSummaryContext'
import { ProfileProvider } from './context/ProfileContext'
import { ShopErrorFallback } from './components/ShopErrorFallback'
import './index.css'

const dsn = import.meta.env.VITE_SENTRY_DSN

if (dsn) {
  Sentry.init({
    dsn:dsn,
    environment: import.meta.env.MODE,
    release: `rent-a-pup@${__APP_VERSION__}`,
    integrations: [
      Sentry.browserTracingIntegration(),
      Sentry.replayIntegration(),
      Sentry.feedbackIntegration({
        colorScheme: 'system',
        autoInject: true,
        useSentryUser: {
          email: 'email',
          name: 'username',
        },
        showEmail: true,
        showName: true,
      }),
    ],
    tracesSampleRate: 1.0,
    replaysSessionSampleRate: 0.1,
    replaysOnErrorSampleRate: 1.0,
  })
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Sentry.ErrorBoundary fallback={<ShopErrorFallback />}>
      <BrowserRouter>
        <ProfileProvider>
          <PackSummaryProvider>
            <App />
          </PackSummaryProvider>
        </ProfileProvider>
      </BrowserRouter>
    </Sentry.ErrorBoundary>
  </StrictMode>,
)
