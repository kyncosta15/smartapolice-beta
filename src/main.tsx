import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App.tsx'
import './index.css'

// Antes recarregávamos automaticamente a página quando um chunk lazy falhava
// ("Failed to fetch dynamically imported module"). Porém isso causava reloads
// inesperados após um período ocioso (a rede falha ao buscar um chunk sob
// demanda e a tela "recarregava sozinha"). Agora apenas registramos no console
// — o usuário continua na tela atual e pode navegar normalmente.
const logChunkLoadError = (message: string | undefined) => {
  if (!message) return;
  const isChunkError =
    message.includes('Failed to fetch dynamically imported module') ||
    message.includes('Importing a module script failed') ||
    message.includes('error loading dynamically imported module');
  if (!isChunkError) return;
  console.warn('[chunk] falha ao carregar módulo lazy:', message);
};

window.addEventListener('error', (event) => {
  logChunkLoadError(event?.message);
});
window.addEventListener('unhandledrejection', (event) => {
  const reason: any = event?.reason;
  logChunkLoadError(typeof reason === 'string' ? reason : reason?.message);
});

const rootElement = document.getElementById("root");
if (!rootElement) throw new Error('Root element not found');

createRoot(rootElement).render(
  <StrictMode>
    <App />
  </StrictMode>
);
