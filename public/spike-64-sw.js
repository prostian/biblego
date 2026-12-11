// Spike #64: speichert jede geladene Byte-Spanne der Kartendatei und liefert
// sie ohne Netz wieder aus. Die Cache API nimmt keine 206-Antworten an; jede
// Spanne liegt deshalb als 200 unter einem Schlüssel, der die Spanne enthält,
// und wird beim Lesen wieder zu 206. Je Kartendatei ein Cache; kommt eine neue
// Datei hinzu, werden die Caches älterer Dateien gelöscht.
//
// Ohne ETag: IONOS bildet ihn aus Größe und Änderungszeit, jedes Deployment
// ändert ihn. Gespeicherte und neue Spannen hätten verschiedene ETags, und
// pmtiles bricht dann ab. Der Inhalt einer Kartendatei ändert sich nie; ein
// neuer Stand bekommt einen neuen Dateinamen.
const APP_CACHE = "app";
const MAP_CACHE_PREFIX = "karte ";

self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (event) =>
  event.waitUntil(self.clients.claim()),
);

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET" || !request.url.startsWith(self.location.origin))
    return;
  const range = request.headers.get("range");
  event.respondWith(range ? mapRange(request, range) : networkFirst(request));
});

async function mapRange(request, range) {
  const key = new URL(request.url);
  const cacheName = MAP_CACHE_PREFIX + key.pathname;
  key.searchParams.set("bereich", range);
  const cache = await caches.open(cacheName);
  const hit = await cache.match(key);
  if (hit) return new Response(hit.body, { status: 206, headers: hit.headers });
  const response = await fetch(request);
  if (response.status !== 206) return response;
  const body = await response.blob();
  const headers = new Headers(response.headers);
  headers.delete("etag");
  await cache.put(key, new Response(body, { headers }));
  await deleteOtherMapCaches(cacheName);
  return new Response(body, { status: 206, headers });
}

async function deleteOtherMapCaches(current) {
  for (const name of await caches.keys()) {
    if (name.startsWith(MAP_CACHE_PREFIX) && name !== current)
      await caches.delete(name);
  }
}

async function networkFirst(request) {
  const cache = await caches.open(APP_CACHE);
  try {
    const response = await fetch(request);
    if (response.ok) await cache.put(request, response.clone());
    return response;
  } catch {
    // vite preview sendet "Vary: Origin"; Modul-Skripte haben offline einen
    // anderen Origin-Kopf als der erste Abruf.
    return (
      (await cache.match(request, { ignoreVary: true })) ?? Response.error()
    );
  }
}
