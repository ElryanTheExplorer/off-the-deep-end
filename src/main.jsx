import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import AquariumGame, { ZenMode } from './AquariumGame.jsx'

var zen = new URLSearchParams(window.location.search).has("zen");

createRoot(document.getElementById('root')).render(
  <StrictMode>
    {zen ? <ZenMode /> : <AquariumGame />}
  </StrictMode>,
)
