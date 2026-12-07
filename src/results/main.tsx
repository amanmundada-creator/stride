import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '../index.css'
import './results.css'
import { ResultsApp } from './ResultsApp'

// The researcher dashboard. Runs entirely in this browser tab: summaries you paste or
// open are read here and kept in memory only. Nothing is uploaded or stored.
const mq = matchMedia('(prefers-color-scheme: dark)')
mq.addEventListener('change', () => { document.documentElement.dataset.theme = mq.matches ? 'dark' : 'light' })

createRoot(document.getElementById('root')!).render(<StrictMode><ResultsApp /></StrictMode>)
