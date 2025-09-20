// FRA Atlas Service Worker for PWA functionality
const CACHE_NAME = "fra-atlas-v1.0.0"
const STATIC_CACHE = "fra-atlas-static-v1.0.0"
const DYNAMIC_CACHE = "fra-atlas-dynamic-v1.0.0"
const MAP_CACHE = "fra-atlas-maps-v1.0.0"

// Static assets to cache
const STATIC_ASSETS = [
  "/",
  "/login",
  "/dashboard",
  "/map",
  "/reports",
  "/upload",
  "/manifest.json",
  "/icon-192.jpg",
  "/icon-512.jpg",
  "/_next/static/css/app/globals.css",
]

// Map tile URLs to cache for offline functionality
const MAP_TILE_PATTERNS = [
  /^https:\/\/api\.mapbox\.com\/styles\/v1\//,
  /^https:\/\/api\.mapbox\.com\/v4\//,
  /^https:\/\/.*\.tiles\.mapbox\.com\//,
]

// Install event - cache static assets
self.addEventListener("install", (event) => {
  console.log("[FRA Atlas SW] Installing service worker...")

  event.waitUntil(
    caches
      .open(STATIC_CACHE)
      .then((cache) => {
        console.log("[FRA Atlas SW] Caching static assets")
        return cache.addAll(STATIC_ASSETS)
      })
      .then(() => {
        console.log("[FRA Atlas SW] Static assets cached successfully")
        return self.skipWaiting()
      })
      .catch((error) => {
        console.error("[FRA Atlas SW] Failed to cache static assets:", error)
      }),
  )
})

// Activate event - clean up old caches
self.addEventListener("activate", (event) => {
  console.log("[FRA Atlas SW] Activating service worker...")

  event.waitUntil(
    caches
      .keys()
      .then((cacheNames) => {
        return Promise.all(
          cacheNames.map((cacheName) => {
            if (cacheName !== STATIC_CACHE && cacheName !== DYNAMIC_CACHE && cacheName !== MAP_CACHE) {
              console.log("[FRA Atlas SW] Deleting old cache:", cacheName)
              return caches.delete(cacheName)
            }
          }),
        )
      })
      .then(() => {
        console.log("[FRA Atlas SW] Service worker activated")
        return self.clients.claim()
      }),
  )
})

// Fetch event - implement caching strategies
self.addEventListener("fetch", (event) => {
  const { request } = event
  const url = new URL(request.url)

  // Skip non-GET requests
  if (request.method !== "GET") {
    return
  }

  // Handle map tiles with cache-first strategy
  if (MAP_TILE_PATTERNS.some((pattern) => pattern.test(request.url))) {
    event.respondWith(
      caches.open(MAP_CACHE).then((cache) => {
        return cache.match(request).then((cachedResponse) => {
          if (cachedResponse) {
            return cachedResponse
          }

          return fetch(request)
            .then((networkResponse) => {
              // Only cache successful responses
              if (networkResponse.status === 200) {
                cache.put(request, networkResponse.clone())
              }
              return networkResponse
            })
            .catch(() => {
              // Return offline fallback for map tiles
              return new Response(JSON.stringify({ error: "Offline - map tiles unavailable" }), {
                status: 503,
                statusText: "Service Unavailable",
                headers: { "Content-Type": "application/json" },
              })
            })
        })
      }),
    )
    return
  }

  // Handle API requests with network-first strategy
  if (url.pathname.startsWith("/api/")) {
    event.respondWith(
      fetch(request)
        .then((networkResponse) => {
          // Cache successful API responses
          if (networkResponse.status === 200) {
            caches.open(DYNAMIC_CACHE).then((cache) => {
              cache.put(request, networkResponse.clone())
            })
          }
          return networkResponse
        })
        .catch(() => {
          // Fallback to cache for API requests
          return caches.match(request).then((cachedResponse) => {
            if (cachedResponse) {
              return cachedResponse
            }

            // Return offline fallback for API
            return new Response(
              JSON.stringify({
                error: "Offline - API unavailable",
                offline: true,
                timestamp: new Date().toISOString(),
              }),
              {
                status: 503,
                statusText: "Service Unavailable",
                headers: { "Content-Type": "application/json" },
              },
            )
          })
        }),
    )
    return
  }

  // Handle static assets with cache-first strategy
  if (STATIC_ASSETS.includes(url.pathname) || url.pathname.startsWith("/_next/")) {
    event.respondWith(
      caches.match(request).then((cachedResponse) => {
        if (cachedResponse) {
          return cachedResponse
        }

        return fetch(request).then((networkResponse) => {
          caches.open(STATIC_CACHE).then((cache) => {
            cache.put(request, networkResponse.clone())
          })
          return networkResponse
        })
      }),
    )
    return
  }

  // Handle navigation requests with network-first, fallback to cache
  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request)
        .then((networkResponse) => {
          caches.open(DYNAMIC_CACHE).then((cache) => {
            cache.put(request, networkResponse.clone())
          })
          return networkResponse
        })
        .catch(() => {
          return caches.match(request).then((cachedResponse) => {
            if (cachedResponse) {
              return cachedResponse
            }

            // Fallback to cached homepage for navigation
            return caches.match("/")
          })
        }),
    )
    return
  }

  // Default: network-first strategy
  event.respondWith(
    fetch(request).catch(() => {
      return caches.match(request)
    }),
  )
})

// Background sync for offline data
self.addEventListener("sync", (event) => {
  console.log("[FRA Atlas SW] Background sync triggered:", event.tag)

  if (event.tag === "background-sync-claims") {
    event.waitUntil(syncOfflineData())
  }
})

// Push notifications for real-time updates
self.addEventListener("push", (event) => {
  console.log("[FRA Atlas SW] Push notification received")

  const options = {
    body: event.data ? event.data.text() : "New update available",
    icon: "/icon-192.jpg",
    badge: "/icon-192.jpg",
    vibrate: [100, 50, 100],
    data: {
      dateOfArrival: Date.now(),
      primaryKey: "1",
    },
    actions: [
      {
        action: "explore",
        title: "View Details",
        icon: "/icon-192.jpg",
      },
      {
        action: "close",
        title: "Close",
        icon: "/icon-192.jpg",
      },
    ],
  }

  event.waitUntil(self.registration.showNotification("FRA Atlas Update", options))
})

// Handle notification clicks
self.addEventListener("notificationclick", (event) => {
  console.log("[FRA Atlas SW] Notification clicked:", event.action)

  event.notification.close()

  if (event.action === "explore") {
    event.waitUntil(clients.openWindow("/"))
  }
})

// Sync offline data when connection is restored
async function syncOfflineData() {
  try {
    console.log("[FRA Atlas SW] Syncing offline data...")

    // Get offline data from IndexedDB or localStorage
    const offlineData = await getOfflineData()

    if (offlineData.length > 0) {
      // Send offline data to server
      const response = await fetch("/api/sync-offline-data", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(offlineData),
      })

      if (response.ok) {
        console.log("[FRA Atlas SW] Offline data synced successfully")
        await clearOfflineData()
      }
    }
  } catch (error) {
    console.error("[FRA Atlas SW] Failed to sync offline data:", error)
  }
}

// Helper functions for offline data management
async function getOfflineData() {
  // Implementation would use IndexedDB to retrieve offline data
  return []
}

async function clearOfflineData() {
  // Implementation would clear synced offline data
  console.log("[FRA Atlas SW] Offline data cleared")
}
