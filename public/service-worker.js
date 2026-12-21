/* CTO online-only PWA. No CacheStorage, no shell, API, credentials or provider caching. */
self.addEventListener("install", event => event.waitUntil(self.skipWaiting()));
self.addEventListener("activate", event => event.waitUntil(self.clients.claim()));

const offlineHtml = `<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex,nofollow"><title>CTO – Hors connexion</title><style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:#f0f2f4;color:#1e120b;font:1rem system-ui,sans-serif}main{max-width:28rem;padding:1.5rem}a{color:#006bb6}h1{font-size:1.4rem}@media(prefers-color-scheme:dark){body{background:#202225;color:#d1d5db}a{color:#77c6ff}}</style></head><body><main><h1>CTO est hors connexion</h1><p>Une connexion Internet est nécessaire pour consulter le catalogue et vos listes. Réessayez lorsque vous êtes connecté.</p><p lang="en">CTO is offline. Reconnect to access the catalogue and your lists.</p><p><a href="/">Accueil / Home</a></p></main></body></html>`;
self.addEventListener("fetch", event => {
  const request = event.request;
  const url = new URL(request.url);
  // Let the browser handle every API call, asset and cross-origin request normally.
  if (request.method !== "GET" || request.mode !== "navigate" || url.origin !== self.location.origin ||
      /^\/api(?:\/|$)/i.test(url.pathname)) return;
  event.respondWith(fetch(request, {cache:"no-store"}).catch(() => new Response(offlineHtml, {
    status:503,
    headers:{"Content-Type":"text/html; charset=utf-8","Cache-Control":"no-store","X-Robots-Tag":"noindex, nofollow"}
  })));
});
