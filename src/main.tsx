import React from 'react'
import ReactDOM from 'react-dom/client'
import './styles.css'
import App from './App.tsx'
import { startAnalytics } from './helpers/analytics'

startAnalytics()

// Renders over the build-time markup instead of hydrating it; scripts/prerender.js explains why.
ReactDOM.createRoot(document.getElementById('root') as HTMLElement).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
)
