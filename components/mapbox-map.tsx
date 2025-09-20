"use client"
import { useEffect, useRef, useState } from "react"
import mapboxgl from "mapbox-gl"
import "mapbox-gl/dist/mapbox-gl.css"
import { endpoints } from "@/lib/api"

// Mock Mapbox token - replace with actual token
mapboxgl.accessToken = process.env.NEXT_PUBLIC_MAPBOX_TOKEN || "pk.mock_token_for_development"

interface MapboxMapProps {
  layers: Array<{
    id: string
    name: string
    visible: boolean
    type: "villages" | "claims" | "water" | "forest"
    color: string
  }>
  onClaimClick: (claim: any) => void
  onMapLoad: (map: mapboxgl.Map) => void
  searchQuery: string
  filters?: { state?: string; district?: string; village?: string }
  onDataSourceStatusChange?: (status: { villages: "live" | "demo"; claims: "live" | "demo" }) => void
}

export function MapboxMap({ layers, onClaimClick, onMapLoad, searchQuery, filters, onDataSourceStatusChange }: MapboxMapProps) {
  const mapContainer = useRef<HTMLDivElement>(null)
  const map = useRef<mapboxgl.Map | null>(null)
  const [isLoaded, setIsLoaded] = useState(false)
  const villagesDataRef = useRef<any>({ type: "FeatureCollection", features: [] })
  const claimsDataRef = useRef<any>({ type: "FeatureCollection", features: [] })

  // Demo data fallback
  const demoVillages = {
    type: "FeatureCollection",
    features: [
      { type: "Feature", properties: { name: "Khargone", population: 15000, claims: 45 }, geometry: { type: "Point", coordinates: [75.6112, 21.8245] } },
      { type: "Feature", properties: { name: "Mandla", population: 12000, claims: 38 }, geometry: { type: "Point", coordinates: [80.3714, 22.5982] } },
      { type: "Feature", properties: { name: "Balaghat", population: 18000, claims: 52 }, geometry: { type: "Point", coordinates: [80.1897, 21.8081] } },
    ],
  }

  const demoClaims = {
    type: "FeatureCollection",
    features: [
      { type: "Feature", properties: { id: "claim-001", claimantName: "Ramesh Kumar", village: "Khargone", status: "pending", blockchainVerified: true }, geometry: { type: "Point", coordinates: [75.6212, 21.8345] } },
      { type: "Feature", properties: { id: "claim-002", claimantName: "Sunita Devi", village: "Mandla", status: "approved", blockchainVerified: true }, geometry: { type: "Point", coordinates: [80.3814, 22.6082] } },
    ],
  }

  useEffect(() => {
    if (!mapContainer.current || map.current) return

    // Initialize map
    map.current = new mapboxgl.Map({
      container: mapContainer.current,
      style: "mapbox://styles/mapbox/satellite-streets-v12", // 3D terrain style
      center: [78.9629, 20.5937], // Center of India
      zoom: 6,
      pitch: 45, // 3D perspective
      bearing: 0,
      antialias: true,
    })

    // Add navigation controls
    map.current.addControl(new mapboxgl.NavigationControl(), "top-right")

    // Add fullscreen control
    map.current.addControl(new mapboxgl.FullscreenControl(), "top-right")

    // Add scale control
    map.current.addControl(new mapboxgl.ScaleControl(), "bottom-left")

    map.current.on("load", () => {
      if (!map.current) return

      // Add 3D terrain
      map.current.addSource("mapbox-dem", {
        type: "raster-dem",
        url: "mapbox://mapbox.mapbox-terrain-dem-v1",
        tileSize: 512,
        maxzoom: 14,
      })

      map.current.setTerrain({ source: "mapbox-dem", exaggeration: 1.5 })

      // Add sky layer for 3D effect
      map.current.addLayer({
        id: "sky",
        type: "sky",
        paint: {
          "sky-type": "atmosphere",
          "sky-atmosphere-sun": [0.0, 0.0],
          "sky-atmosphere-sun-intensity": 15,
        },
      })

      // Add villages layer
      map.current.addSource("villages", {
        type: "geojson",
        data: villagesDataRef.current,
      })

      map.current.addLayer({
        id: "villages-layer",
        type: "circle",
        source: "villages",
        paint: {
          "circle-radius": ["interpolate", ["linear"], ["zoom"], 6, 8, 12, 20],
          "circle-color": "#164e63",
          "circle-stroke-width": 2,
          "circle-stroke-color": "#ffffff",
          "circle-opacity": 0.8,
        },
      })

      // Add claims layer
      map.current.addSource("claims", {
        type: "geojson",
        data: claimsDataRef.current,
      })

      map.current.addLayer({
        id: "claims-layer",
        type: "circle",
        source: "claims",
        paint: {
          "circle-radius": ["interpolate", ["linear"], ["zoom"], 6, 6, 12, 15],
          "circle-color": [
            "case",
            ["==", ["get", "status"], "approved"],
            "#16a34a",
            ["==", ["get", "status"], "rejected"],
            "#dc2626",
            "#d97706",
          ],
          "circle-stroke-width": 2,
          "circle-stroke-color": "#ffffff",
          "circle-opacity": 0.9,
        },
      })

      // Add click handlers
      map.current.on("click", "claims-layer", (e) => {
        if (e.features && e.features[0]) {
          const feature = e.features[0]
          const claim = {
            id: feature.properties?.id,
            claimantName: feature.properties?.claimantName,
            village: feature.properties?.village,
            coordinates: feature.geometry.type === "Point" ? feature.geometry.coordinates : [0, 0],
            status: feature.properties?.status,
            blockchainVerified: feature.properties?.blockchainVerified,
          }
          onClaimClick(claim)
        }
      })

      // Add hover effects
      map.current.on("mouseenter", "claims-layer", () => {
        if (map.current) {
          map.current.getCanvas().style.cursor = "pointer"
        }
      })

      map.current.on("mouseleave", "claims-layer", () => {
        if (map.current) {
          map.current.getCanvas().style.cursor = ""
        }
      })

      setIsLoaded(true)
      onMapLoad(map.current)
    })

    return () => {
      if (map.current) {
        map.current.remove()
        map.current = null
      }
    }
  }, [onClaimClick, onMapLoad])

  // Load data from API when map is ready
  useEffect(() => {
    if (!map.current || !isLoaded) return

    const loadVillages = async () => {
      try {
        const res = await endpoints.getVillages({ params: filters })
        villagesDataRef.current = res.data
        onDataSourceStatusChange?.({ villages: "live", claims: currentStatus.claims })
      } catch (e) {
        console.warn("[Map] Using demo villages due to API error", e)
        villagesDataRef.current = demoVillages
        onDataSourceStatusChange?.({ villages: "demo", claims: currentStatus.claims })
      }
      if (map.current?.getSource("villages")) {
        ;(map.current.getSource("villages") as mapboxgl.GeoJSONSource).setData(villagesDataRef.current)
      }
    }

    const loadClaims = async () => {
      try {
        const res = await endpoints.getClaims({ params: filters })
        claimsDataRef.current = res.data
        onDataSourceStatusChange?.({ villages: currentStatus.villages, claims: "live" })
      } catch (e) {
        console.warn("[Map] Using demo claims due to API error", e)
        claimsDataRef.current = demoClaims
        onDataSourceStatusChange?.({ villages: currentStatus.villages, claims: "demo" })
      }
      if (map.current?.getSource("claims")) {
        ;(map.current.getSource("claims") as mapboxgl.GeoJSONSource).setData(claimsDataRef.current)
      }
    }

    const currentStatus = { villages: "demo" as const, claims: "demo" as const }
    loadVillages()
    loadClaims()
  }, [isLoaded, filters])

  // Update layer visibility
  useEffect(() => {
    if (!map.current || !isLoaded) return

    layers.forEach((layer) => {
      const layerId = `${layer.id}-layer`
      if (map.current?.getLayer(layerId)) {
        map.current.setLayoutProperty(layerId, "visibility", layer.visible ? "visible" : "none")
      }
    })
  }, [layers, isLoaded])

  // Handle search queries
  useEffect(() => {
    if (!map.current || !searchQuery || !isLoaded) return

    // Simple search implementation - in production, this would query a geocoding service
    if (searchQuery.toLowerCase().includes("khargone")) {
      map.current.flyTo({
        center: [75.6112, 21.8245],
        zoom: 12,
        pitch: 60,
        bearing: 45,
        duration: 2000,
      })
    } else if (searchQuery.toLowerCase().includes("mandla")) {
      map.current.flyTo({
        center: [80.3714, 22.5982],
        zoom: 12,
        pitch: 60,
        bearing: 45,
        duration: 2000,
      })
    }
  }, [searchQuery, isLoaded])

  return (
    <div className="relative w-full h-full">
      <div ref={mapContainer} className="w-full h-full" />
      {!isLoaded && (
        <div className="absolute inset-0 bg-background/80 flex items-center justify-center">
          <div className="text-center space-y-2">
            <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin mx-auto" />
            <p className="text-sm text-muted-foreground">Loading 3D terrain map...</p>
          </div>
        </div>
      )}
    </div>
  )
}
