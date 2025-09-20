"use client"
import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Download, X, Smartphone, Wifi, WifiOff } from "lucide-react"
import { pwaManager } from "@/lib/pwa"

export function PWAInstallPrompt() {
  const [showInstallPrompt, setShowInstallPrompt] = useState(false)
  const [isOnline, setIsOnline] = useState(true)
  const [showUpdatePrompt, setShowUpdatePrompt] = useState(false)

  useEffect(() => {
    // Check if install prompt is available
    const checkInstallPrompt = () => {
      setShowInstallPrompt(pwaManager.canInstall())
    }

    // Listen for PWA events
    const handleUpdateAvailable = () => {
      setShowUpdatePrompt(true)
    }

    const handleConnectionChange = (event: CustomEvent) => {
      setIsOnline(event.detail.isOnline)
    }

    window.addEventListener("pwa-update-available", handleUpdateAvailable)
    window.addEventListener("pwa-connection-change", handleConnectionChange as EventListener)

    // Check initial state
    checkInstallPrompt()
    setIsOnline(navigator.onLine)

    // Periodic check for install prompt
    const interval = setInterval(checkInstallPrompt, 5000)

    return () => {
      window.removeEventListener("pwa-update-available", handleUpdateAvailable)
      window.removeEventListener("pwa-connection-change", handleConnectionChange as EventListener)
      clearInterval(interval)
    }
  }, [])

  const handleInstall = async () => {
    const success = await pwaManager.showInstallPrompt()
    if (success) {
      setShowInstallPrompt(false)
    }
  }

  const handleUpdateApp = () => {
    window.location.reload()
  }

  return (
    <>
      {/* Connection Status */}
      <div className="fixed top-20 right-4 z-40">
        <Badge
          variant={isOnline ? "default" : "destructive"}
          className={`flex items-center gap-1 ${isOnline ? "bg-green-600" : "bg-red-600 animate-pulse"}`}
        >
          {isOnline ? <Wifi className="h-3 w-3" /> : <WifiOff className="h-3 w-3" />}
          {isOnline ? "Online" : "Offline"}
        </Badge>
      </div>

      {/* Install Prompt */}
      {showInstallPrompt && (
        <div className="fixed bottom-4 right-4 z-50">
          <Card className="w-80 shadow-2xl border-primary/20 bg-card/95 backdrop-blur-sm">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="flex items-center gap-2 text-lg">
                  <Smartphone className="h-5 w-5 text-primary" />
                  Install FRA Atlas
                </CardTitle>
                <Button variant="ghost" size="icon" onClick={() => setShowInstallPrompt(false)} className="h-6 w-6">
                  <X className="h-3 w-3" />
                </Button>
              </div>
              <CardDescription>Install the app for offline access and better performance</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="text-xs text-muted-foreground space-y-1">
                <div className="flex items-center gap-2">
                  <div className="w-2 h-2 bg-green-500 rounded-full" />
                  Works offline with cached maps
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-2 h-2 bg-green-500 rounded-full" />
                  Faster loading and performance
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-2 h-2 bg-green-500 rounded-full" />
                  Push notifications for updates
                </div>
              </div>
              <Button onClick={handleInstall} className="w-full bg-primary hover:bg-primary/90">
                <Download className="mr-2 h-4 w-4" />
                Install App
              </Button>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Update Prompt */}
      {showUpdatePrompt && (
        <div className="fixed bottom-4 left-4 z-50">
          <Card className="w-80 shadow-2xl border-accent/20 bg-card/95 backdrop-blur-sm">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="flex items-center gap-2 text-lg">
                  <Download className="h-5 w-5 text-accent" />
                  Update Available
                </CardTitle>
                <Button variant="ghost" size="icon" onClick={() => setShowUpdatePrompt(false)} className="h-6 w-6">
                  <X className="h-3 w-3" />
                </Button>
              </div>
              <CardDescription>A new version of FRA Atlas is available</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <Button onClick={handleUpdateApp} className="w-full bg-accent hover:bg-accent/90">
                Update Now
              </Button>
            </CardContent>
          </Card>
        </div>
      )}
    </>
  )
}
