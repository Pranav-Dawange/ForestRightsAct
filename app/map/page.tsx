"use client"
import { useState } from "react"
import { TopNav } from "@/components/top-nav"
import { MapboxMap } from "@/components/mapbox-map"
import { LayerToggle } from "@/components/layer-toggle"
import { VoiceSearch } from "@/components/voice-search"
import { ClaimPopup } from "@/components/claim-popup"
import { useI18n } from "@/components/i18n-provider"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Layers, Search, Navigation, Maximize2, Download } from "lucide-react"

interface MapLayer {
  id: string
  name: string
  visible: boolean
  type: "villages" | "claims" | "water" | "forest"
  color: string
}

interface ClaimData {
  id: string
  claimantName: string
  village: string
  coordinates: [number, number]
  status: "pending" | "approved" | "rejected"
  documentUrl?: string
  blockchainVerified: boolean
}

export default function MapPage() {
  const { t } = useI18n()
  const [sourceStatus, setSourceStatus] = useState<{ villages: "live" | "demo"; claims: "live" | "demo" }>({ villages: "demo", claims: "demo" })
  const [filters, setFilters] = useState<{ state?: string; district?: string; village?: string }>({ state: "Madhya Pradesh" })
  const [layers, setLayers] = useState<MapLayer[]>([
    { id: "villages", name: t("map.villages"), visible: true, type: "villages", color: "#164e63" },
    { id: "claims", name: t("map.claims"), visible: true, type: "claims", color: "#d97706" },
    { id: "water", name: t("map.water"), visible: false, type: "water", color: "#0ea5e9" },
    { id: "forest", name: t("map.forest"), visible: false, type: "forest", color: "#16a34a" },
  ])
  const [selectedClaim, setSelectedClaim] = useState<ClaimData | null>(null)
  const [isFullscreen, setIsFullscreen] = useState(false)
  const [searchQuery, setSearchQuery] = useState("")
  const [mapInstance, setMapInstance] = useState<any>(null)

  const handleLayerToggle = (layerId: string) => {
    setLayers((prev) => prev.map((layer) => (layer.id === layerId ? { ...layer, visible: !layer.visible } : layer)))
  }

  const handleVoiceSearch = (query: string) => {
    setSearchQuery(query)
    // Implement search logic - fly to location, highlight features, etc.
    if (mapInstance && query.toLowerCase().includes("village")) {
      // Example: fly to a village
      mapInstance.flyTo({
        center: [78.9629, 20.5937], // Center of India
        zoom: 10,
        pitch: 45,
        bearing: 0,
      })
    }
  }

  const handleClaimClick = (claim: ClaimData) => {
    setSelectedClaim(claim)
  }

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen()
      setIsFullscreen(true)
    } else {
      document.exitFullscreen()
      setIsFullscreen(false)
    }
  }

  const exportMap = () => {
    if (mapInstance) {
      const canvas = mapInstance.getCanvas()
      const link = document.createElement("a")
      link.download = "fra-atlas-map.png"
      link.href = canvas.toDataURL()
      link.click()
    }
  }

  return (
    <div className="min-h-screen bg-background">
      <TopNav />

      <div className="relative h-[calc(100vh-4rem)]">
        {/* Map Container */}
        <div className="absolute inset-0">
          <MapboxMap
            layers={layers}
            onClaimClick={handleClaimClick}
            onMapLoad={setMapInstance}
            searchQuery={searchQuery}
            filters={filters}
            onDataSourceStatusChange={setSourceStatus}
          />
        </div>

        {/* Left Panel - Layer Controls */}
        <Card className="absolute top-4 left-4 w-80 max-h-[calc(100vh-8rem)] overflow-y-auto bg-card/95 backdrop-blur-sm border-border/50">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-lg">
              <Layers className="h-5 w-5 text-primary" />
              {t("map.layers")}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {/* Voice Search */}
            <div className="space-y-2">
              <VoiceSearch onSearch={handleVoiceSearch} />
            </div>

            {/* Filters */}
            <div className="grid grid-cols-1 gap-2">
              <select
                className="h-9 rounded-md border bg-background/50 px-2 text-sm"
                value={filters.state || ""}
                onChange={(e) => setFilters((f) => ({ ...f, state: e.target.value }))}
              >
                <option value="">State</option>
                <option>Madhya Pradesh</option>
                <option>Tripura</option>
                <option>Odisha</option>
                <option>Telangana</option>
              </select>
              <input
                className="h-9 rounded-md border bg-background/50 px-2 text-sm"
                placeholder="District"
                value={filters.district || ""}
                onChange={(e) => setFilters((f) => ({ ...f, district: e.target.value }))}
              />
              <input
                className="h-9 rounded-md border bg-background/50 px-2 text-sm"
                placeholder="Village"
                value={filters.village || ""}
                onChange={(e) => setFilters((f) => ({ ...f, village: e.target.value }))}
              />
              <Button variant="secondary" size="sm" onClick={() => setFilters({})}>
                Clear Filters
              </Button>
            </div>

            {/* Layer Toggles */}
            <div className="space-y-3">
              {layers.map((layer) => (
                <LayerToggle key={layer.id} layer={layer} onToggle={() => handleLayerToggle(layer.id)} isAccessible />
              ))}
            </div>

            {/* Map Controls */}
            <div className="pt-4 border-t border-border/50 space-y-2">
              <Button
                variant="outline"
                size="sm"
                onClick={toggleFullscreen}
                className="w-full justify-start bg-transparent"
              >
                <Maximize2 className="mr-2 h-4 w-4" />
                {isFullscreen ? "Exit Fullscreen" : "Fullscreen View"}
              </Button>
              <Button variant="outline" size="sm" onClick={exportMap} className="w-full justify-start bg-transparent">
                <Download className="mr-2 h-4 w-4" />
                Export Map
              </Button>
            </div>

            {/* Legend */}
            <div className="pt-4 border-t border-border/50">
              <h4 className="text-sm font-medium mb-3">Legend</h4>
              <div className="space-y-2">
                {layers
                  .filter((layer) => layer.visible)
                  .map((layer) => (
                    <div key={layer.id} className="flex items-center gap-2">
                      <div
                        className="w-3 h-3 rounded-full"
                        style={{ backgroundColor: layer.color }}
                        aria-hidden="true"
                      />
                      <span className="text-xs text-muted-foreground">{layer.name}</span>
                    </div>
                  ))}
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Top Right - Search and Status */}
        <div className="absolute top-4 right-4 flex flex-col gap-2">
          <Card className="bg-card/95 backdrop-blur-sm border-border/50">
            <CardContent className="p-3">
              <div className="flex items-center gap-2">
                <Search className="h-4 w-4 text-muted-foreground" />
                <span className="text-sm text-muted-foreground">
                  {searchQuery || "Use voice search or click features"}
                </span>
              </div>
              <div className="mt-2 text-[11px] text-muted-foreground">
                Data: Villages <Badge variant="outline" className="mx-1 text-[10px]">{sourceStatus.villages.toUpperCase()}</Badge>
                Claims <Badge variant="outline" className="mx-1 text-[10px]">{sourceStatus.claims.toUpperCase()}</Badge>
              </div>
            </CardContent>
          </Card>

          {/* Connection Status */}
          <Card className="bg-card/95 backdrop-blur-sm border-border/50">
            <CardContent className="p-3">
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse" />
                <span className="text-xs text-muted-foreground">Real-time Updates Active</span>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Claim Popup */}
        {selectedClaim && (
          <ClaimPopup claim={selectedClaim} onClose={() => setSelectedClaim(null)} onDSSRecommend={() => {}} />
        )}

        {/* Bottom Status Bar */}
        <div className="absolute bottom-4 left-1/2 -translate-x-1/2">
          <Card className="bg-card/95 backdrop-blur-sm border-border/50">
            <CardContent className="p-3">
              <div className="flex items-center gap-4 text-xs text-muted-foreground">
                <div className="flex items-center gap-1">
                  <Navigation className="h-3 w-3" />
                  3D Terrain Enabled
                </div>
                <div className="flex items-center gap-1">
                  <Badge variant="outline" className="text-xs">
                    Offline Ready
                  </Badge>
                </div>
                <div>© FRA Atlas 2025</div>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    const steps = [
                      { center: [75.6112, 21.8245], zoom: 10, pitch: 60, bearing: 20 },
                      { center: [80.3714, 22.5982], zoom: 11.5, pitch: 60, bearing: 45 },
                      { center: [80.1897, 21.8081], zoom: 11, pitch: 60, bearing: 0 },
                    ]
                    let i = 0
                    const run = () => {
                      if (!mapInstance || i >= steps.length) return
                      mapInstance.flyTo({ ...steps[i], duration: 2500 })
                      i += 1
                      setTimeout(run, 2800)
                    }
                    run()
                  }}
                >
                  Demo Tour
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
