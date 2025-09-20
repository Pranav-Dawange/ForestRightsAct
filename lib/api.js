import axios from "axios"

// Create axios instance with base configuration
const api = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_BASE || "http://localhost:8000/api",
  timeout: 30000,
  headers: {
    "Content-Type": "application/json",
  },
})

// Request interceptor for auth tokens
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem("fra-atlas-token")
    if (token) {
      config.headers.Authorization = `Bearer ${token}`
    }
    return config
  },
  (error) => {
    return Promise.reject(error)
  },
)

// Response interceptor for error handling
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem("fra-atlas-token")
      window.location.href = "/login"
    }
    return Promise.reject(error)
  },
)

// WebSocket connection for real-time updates
class WebSocketManager {
  constructor() {
    this.ws = null
    this.reconnectAttempts = 0
    this.maxReconnectAttempts = 5
    this.reconnectInterval = 1000
    this.listeners = new Map()
  }

  connect() {
    const wsUrl = process.env.NEXT_PUBLIC_WS_URL || "ws://localhost:8000/ws"

    try {
      this.ws = new WebSocket(wsUrl)

      this.ws.onopen = () => {
        console.log("[FRA Atlas] WebSocket connected")
        this.reconnectAttempts = 0
      }

      this.ws.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data)
          this.notifyListeners(data.type, data.payload)
        } catch (error) {
          console.error("[FRA Atlas] WebSocket message parse error:", error)
        }
      }

      this.ws.onclose = () => {
        console.log("[FRA Atlas] WebSocket disconnected")
        this.attemptReconnect()
      }

      this.ws.onerror = (error) => {
        console.error("[FRA Atlas] WebSocket error:", error)
      }
    } catch (error) {
      console.error("[FRA Atlas] WebSocket connection failed:", error)
      this.attemptReconnect()
    }
  }

  attemptReconnect() {
    if (this.reconnectAttempts < this.maxReconnectAttempts) {
      this.reconnectAttempts++
      setTimeout(() => {
        console.log(
          `[FRA Atlas] Attempting WebSocket reconnection ${this.reconnectAttempts}/${this.maxReconnectAttempts}`,
        )
        this.connect()
      }, this.reconnectInterval * this.reconnectAttempts)
    }
  }

  subscribe(eventType, callback) {
    if (!this.listeners.has(eventType)) {
      this.listeners.set(eventType, new Set())
    }
    this.listeners.get(eventType).add(callback)
  }

  unsubscribe(eventType, callback) {
    if (this.listeners.has(eventType)) {
      this.listeners.get(eventType).delete(callback)
    }
  }

  notifyListeners(eventType, payload) {
    if (this.listeners.has(eventType)) {
      this.listeners.get(eventType).forEach((callback) => {
        try {
          callback(payload)
        } catch (error) {
          console.error("[FRA Atlas] Listener callback error:", error)
        }
      })
    }
  }

  send(message) {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(message))
    }
  }

  disconnect() {
    if (this.ws) {
      this.ws.close()
      this.ws = null
    }
  }
}

// Create singleton WebSocket manager
export const wsManager = new WebSocketManager()

// API endpoints
export const endpoints = {
  // Authentication
  login: (credentials) => api.post("/auth/login", credentials),
  logout: () => api.post("/auth/logout"),
  getCurrentUser: () => api.get("/auth/me"),

  // Dashboard stats
  getStats: () => api.get("/stats"),

  // Map data - Updated to match backend endpoints
  getVillages: (params) => api.get("/gis/villages", { params }),
  getClaims: (params) => api.get("/gis/claims", { params }),
  getWaterAssets: (params) => api.get("/gis/water", { params }),
  getForestAssets: (params) => api.get("/gis/forest", { params }),
  getLanduseAssets: (params) => api.get("/gis/landuse", { params }),
  getAllLayers: (params) => api.get("/gis/layers", { params }),

  // FRA Documents - Updated to match backend
  uploadDocument: (formData, onProgress) =>
    api.post("/fra-docs/upload", formData, {
      headers: { "Content-Type": "multipart/form-data" },
      onUploadProgress: onProgress,
    }),
  extractMetadata: (fileId, claimType) => 
    api.post("/fra-docs/extract-metadata", { file_id: fileId, claim_type: claimType }),
  getFRAClaims: (params) => api.get("/fra-docs/claims", { params }),

  // Asset Mapping - Updated to match backend
  runAssetMapping: (villageId, satelliteSource, modelVersion) =>
    api.post(`/asset-mapping/run?village_id=${villageId}&satellite_source=${satelliteSource}&model_version=${modelVersion}`),
  getVillageAssets: (villageId, assetType) =>
    api.get(`/asset-mapping/village/${villageId}`, { params: { asset_type: assetType } }),
  getAssetTypes: () => api.get("/asset-mapping/types"),
  getAssetStatistics: (villageId) =>
    api.get("/asset-mapping/statistics", { params: { village_id: villageId } }),

  // Decision Support System - Updated to match backend
  getDSSRecommendations: (request) => api.post("/dss/recommend", request),
  getAvailableSchemes: (category) => api.get("/dss/schemes", { params: { category } }),
  getSchemeDetails: (schemeId) => api.get(`/dss/schemes/${schemeId}`),
  getVillageAnalysis: (villageId) => api.get(`/dss/analysis/${villageId}`),

  // Reports (placeholder - to be implemented)
  getReports: (params) => api.get("/reports", { params }),
  exportReports: (format, params) =>
    api.get(`/reports/export/${format}`, {
      params,
      responseType: "blob",
    }),
}

export default api
