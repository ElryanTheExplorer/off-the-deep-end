import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import AquariumGame, { ZenMode } from './AquariumGame.jsx'

/* global __FORCE_ZEN__ */
var zen = __FORCE_ZEN__ || new URLSearchParams(window.location.search).has("zen") || window.location.hash === "#zen";

createRoot(document.getElementById('root')).render(
  <StrictMode>
    {zen ? <ZenMode /> : <AquariumGame />}
  </StrictMode>,
)
