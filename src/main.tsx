import React from 'react';
import ReactDOM from 'react-dom/client';
import { ThemeProvider, CssBaseline } from '@mui/material';
import { theme } from './theme';
import App from './App';
import './index.css';

// ---- API authentication ----
// Every request from the panel to the API (fetch and XMLHttpRequest) carries the admin session token
// obtained at login. A 401 from the API ends the session and returns to the login screen.
const API_ORIGIN = new URL(import.meta.env.VITE_API_BASE_URL || '/api/v1', window.location.origin).origin;
const isApiCall = (url: string): boolean => {
  try {
    const u = new URL(url, window.location.href);
    return u.origin === API_ORIGIN && u.pathname.includes('/api/v1/') && !u.pathname.includes('/api/v1/auth/');
  } catch {
    return false;
  }
};
const sessionToken = (): string | null => sessionStorage.getItem('ct_token');
const endSession = () => {
  sessionStorage.removeItem('ct_token');
  sessionStorage.removeItem('tower_auth');
  window.dispatchEvent(new Event('ct-session-expired'));
};

const nativeFetch = window.fetch.bind(window);
window.fetch = async (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
  const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
  const token = sessionToken();
  const api = isApiCall(url);
  if (api && token) {
    const headers = new Headers(init?.headers ?? (input instanceof Request ? input.headers : undefined));
    if (!headers.has('Authorization')) headers.set('Authorization', `Bearer ${token}`);
    init = { ...init, headers };
  }
  const response = await nativeFetch(input, init);
  if (api && token && response.status === 401) endSession();
  return response;
};

const xhrUrls = new WeakMap<XMLHttpRequest, string>();
const nativeOpen = XMLHttpRequest.prototype.open;
const nativeSend = XMLHttpRequest.prototype.send;
XMLHttpRequest.prototype.open = function (this: XMLHttpRequest, ...args: unknown[]) {
  xhrUrls.set(this, String(args[1]));
  return (nativeOpen as (...a: unknown[]) => void).apply(this, args);
} as typeof XMLHttpRequest.prototype.open;
XMLHttpRequest.prototype.send = function (this: XMLHttpRequest, body?: Document | XMLHttpRequestBodyInit | null) {
  const token = sessionToken();
  if (token && isApiCall(xhrUrls.get(this) ?? '')) {
    this.setRequestHeader('Authorization', `Bearer ${token}`);
    this.addEventListener('load', () => { if (this.status === 401) endSession(); });
  }
  return nativeSend.call(this, body);
};

ReactDOM.createRoot(document.getElementById('root') as HTMLElement).render(
  <React.StrictMode>
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <App />
    </ThemeProvider>
  </React.StrictMode>,
);