/** Reports a page view or an error from the browser. Only the path is sent: the rest of an address can hold tokens. */
export function track(name: 'page_view' | 'error', detail?: string) {
  if (process.env.NODE_ENV !== 'production') return;
  navigator.sendBeacon?.('/api/events', JSON.stringify({ name, path: location.pathname, detail }));
}
