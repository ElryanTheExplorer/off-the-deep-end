import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import AquariumGame from './AquariumGame.jsx'
import ZenScape from './ZenScape.jsx'

/* global __FORCE_ZEN__ */
var zen = __FORCE_ZEN__ || new URLSearchParams(window.location.search).has("zen") || /#zen\b/.test(window.location.hash);

createRoot(document.getElementById('root')).render(
  <StrictMode>
    {zen ? <ZenScape /> : <AquariumGame />}
  </StrictMode>,
)
