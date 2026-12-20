import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';

if ('serviceWorker' in navigator) {
  if (import.meta.env.PROD) {
    window.addEventListener('load', () => {
      fetch('/sw.js', {cache: 'no-store', redirect: 'manual'})
        .then((res) => {
          const contentType = res.headers.get('content-type') ?? '';
          if (
            res.type !== 'opaqueredirect' &&
            res.ok &&
            !res.redirected &&
            contentType.includes('javascript')
          ) {
            return navigator.serviceWorker.register('/sw.js', {scope: '/'});
          }
          return undefined;
        })
        .catch(() => {
          // Skip registration when hosted behind a redirect or restricted frame.
        });
    });
  } else {
    navigator.serviceWorker
      .getRegistrations()
      .then((regs) => {
        for (const reg of regs) {
          if (reg.active?.scriptURL.includes('dev-sw.js')) {
            void reg.unregister();
          }
        }
      })
      .catch(() => {});
  }
}

createRoot(document.getElementById('root')!).render(<App />);
