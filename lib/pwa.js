// PWA utilities and offline functionality
const isBrowser = typeof window !== "undefined" && typeof navigator !== "undefined"
class PWAManager {
  constructor() {
    // Avoid touching browser globals on the server
    this.isOnline = isBrowser ? navigator.onLine : false
    this.installPrompt = null
    this.registration = null

    this.init()
  }

  async init() {
    if (!isBrowser) return
    // Register service worker
    if ("serviceWorker" in navigator) {
      try {
        this.registration = await navigator.serviceWorker.register("/sw.js")
        console.log("[PWA] Service worker registered successfully")

        // Listen for updates
        this.registration.addEventListener("updatefound", () => {
          console.log("[PWA] Service worker update found")
          this.handleServiceWorkerUpdate()
        })
      } catch (error) {
        console.error("[PWA] Service worker registration failed:", error)
      }
    }

    // Handle install prompt
    window.addEventListener("beforeinstallprompt", (e) => {
      e.preventDefault()
      this.installPrompt = e
      console.log("[PWA] Install prompt available")
    })

    // Handle online/offline status
    window.addEventListener("online", () => {
      this.isOnline = true
      console.log("[PWA] Connection restored")
      this.handleOnlineStatusChange(true)
    })

    window.addEventListener("offline", () => {
      this.isOnline = false
      console.log("[PWA] Connection lost")
      this.handleOnlineStatusChange(false)
    })

    // Handle app installed
    window.addEventListener("appinstalled", () => {
      console.log("[PWA] App installed successfully")
      this.installPrompt = null
    })
  }

  // Show install prompt
  async showInstallPrompt() {
    if (!this.installPrompt) {
      return false
    }

    try {
      this.installPrompt.prompt()
      const { outcome } = await this.installPrompt.userChoice
      console.log("[PWA] Install prompt outcome:", outcome)

      if (outcome === "accepted") {
        this.installPrompt = null
        return true
      }
      return false
    } catch (error) {
      console.error("[PWA] Install prompt failed:", error)
      return false
    }
  }

  // Check if app can be installed
  canInstall() {
    return this.installPrompt !== null
  }

  // Handle service worker updates
  handleServiceWorkerUpdate() {
    if (!isBrowser || !this.registration) return
    const newWorker = this.registration.installing

    newWorker.addEventListener("statechange", () => {
      if (newWorker.state === "installed" && navigator.serviceWorker.controller) {
        // New service worker is available
        this.showUpdateNotification()
      }
    })
  }

  // Show update notification
  showUpdateNotification() {
    // This would trigger a UI notification about available updates
    console.log("[PWA] App update available")

    // Dispatch custom event for UI to handle
    if (isBrowser) {
      window.dispatchEvent(new CustomEvent("pwa-update-available"))
    }
  }

  // Handle online/offline status changes
  handleOnlineStatusChange(isOnline) {
    if (isBrowser) {
      // Dispatch custom event for UI to handle
      window.dispatchEvent(
        new CustomEvent("pwa-connection-change", {
          detail: { isOnline },
        }),
      )
    }

    if (isOnline) {
      // Trigger background sync when coming back online
      this.triggerBackgroundSync()
    }
  }

  // Trigger background sync
  async triggerBackgroundSync() {
    if (
      isBrowser &&
      "serviceWorker" in navigator &&
      typeof window.ServiceWorkerRegistration !== "undefined" &&
      "sync" in window.ServiceWorkerRegistration.prototype
    ) {
      try {
        const registration = await navigator.serviceWorker.ready
        await registration.sync.register("background-sync-claims")
        console.log("[PWA] Background sync registered")
      } catch (error) {
        console.error("[PWA] Background sync registration failed:", error)
      }
    }
  }

  // Cache management
  async clearCache() {
    if (isBrowser && "caches" in window) {
      try {
        const cacheNames = await caches.keys()
        await Promise.all(cacheNames.map((cacheName) => caches.delete(cacheName)))
        console.log("[PWA] Cache cleared successfully")
        return true
      } catch (error) {
        console.error("[PWA] Failed to clear cache:", error)
        return false
      }
    }
    return false
  }

  // Get cache size
  async getCacheSize() {
    if (isBrowser && "caches" in window && "storage" in navigator && "estimate" in navigator.storage) {
      try {
        const estimate = await navigator.storage.estimate()
        return {
          used: estimate.usage,
          available: estimate.quota,
          percentage: Math.round((estimate.usage / estimate.quota) * 100),
        }
      } catch (error) {
        console.error("[PWA] Failed to get cache size:", error)
        return null
      }
    }
    return null
  }
}

// Create singleton instance only in the browser
export const pwaManager = isBrowser ? new PWAManager() : null

// Offline data management using IndexedDB
class OfflineDataManager {
  constructor() {
    this.dbName = "FRAAtlasDB"
    this.dbVersion = 1
    this.db = null

    this.init()
  }

  async init() {
    try {
      this.db = await this.openDB()
      console.log("[Offline] IndexedDB initialized")
    } catch (error) {
      console.error("[Offline] IndexedDB initialization failed:", error)
    }
  }

  openDB() {
    return new Promise((resolve, reject) => {
      const request = indexedDB.open(this.dbName, this.dbVersion)

      request.onerror = () => reject(request.error)
      request.onsuccess = () => resolve(request.result)

      request.onupgradeneeded = (event) => {
        const db = event.target.result

        // Create object stores
        if (!db.objectStoreNames.contains("claims")) {
          const claimsStore = db.createObjectStore("claims", { keyPath: "id" })
          claimsStore.createIndex("status", "status", { unique: false })
          claimsStore.createIndex("village", "village", { unique: false })
        }

        if (!db.objectStoreNames.contains("offline_actions")) {
          db.createObjectStore("offline_actions", { keyPath: "id", autoIncrement: true })
        }

        if (!db.objectStoreNames.contains("map_tiles")) {
          db.createObjectStore("map_tiles", { keyPath: "url" })
        }
      }
    })
  }

  async storeOfflineAction(action) {
    if (!this.db) return false

    try {
      const transaction = this.db.transaction(["offline_actions"], "readwrite")
      const store = transaction.objectStore("offline_actions")

      await store.add({
        ...action,
        timestamp: new Date().toISOString(),
        synced: false,
      })

      console.log("[Offline] Action stored for sync:", action.type)
      return true
    } catch (error) {
      console.error("[Offline] Failed to store offline action:", error)
      return false
    }
  }

  async getOfflineActions() {
    if (!this.db) return []

    try {
      const transaction = this.db.transaction(["offline_actions"], "readonly")
      const store = transaction.objectStore("offline_actions")
      const request = store.getAll()

      return new Promise((resolve, reject) => {
        request.onsuccess = () => resolve(request.result.filter((action) => !action.synced))
        request.onerror = () => reject(request.error)
      })
    } catch (error) {
      console.error("[Offline] Failed to get offline actions:", error)
      return []
    }
  }

  async markActionSynced(actionId) {
    if (!this.db) return false

    try {
      const transaction = this.db.transaction(["offline_actions"], "readwrite")
      const store = transaction.objectStore("offline_actions")

      const action = await store.get(actionId)
      if (action) {
        action.synced = true
        await store.put(action)
        return true
      }
      return false
    } catch (error) {
      console.error("[Offline] Failed to mark action as synced:", error)
      return false
    }
  }
}

export const offlineDataManager = new OfflineDataManager()
