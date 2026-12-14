import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from '@/app/App';
import { installUiSounds } from '@/audio/uiSounds';
import '@/i18n';
import '@/ui/styles.css';

installUiSounds();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
