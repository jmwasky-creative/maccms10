import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from '@/App';
import '@/index.css';
import '@/themes.css';

const SKINS = ['default', 'gold', 'aurora', 'light'] as const;
type Skin = (typeof SKINS)[number];

function isSkin(value: string | null | undefined): value is Skin {
  return !!value && (SKINS as readonly string[]).includes(value);
}

// ?theme= lasts for this tab only, so in-app navigation keeps the preview
// without overriding the skin chosen at build time.
const SKIN_SESSION_KEY = 'seerr-skin';
const requested = new URLSearchParams(location.search).get('theme');
if (isSkin(requested)) sessionStorage.setItem(SKIN_SESSION_KEY, requested);

const stored = sessionStorage.getItem(SKIN_SESSION_KEY);
const configured = import.meta.env.VITE_SKIN;
const skin: Skin = isSkin(stored) ? stored : isSkin(configured) ? configured : 'default';
if (skin !== 'default') document.documentElement.dataset.theme = skin;

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
