"use client"
import { useState, useEffect } from "react"
import { TopNav } from "@/components/top-nav"
import { KpiCard } from "@/components/kpi-card"
import { NotificationCard } from "@/components/notification-card"
import { VoiceSearch } from "@/components/voice-search"
import { ClaimsChart } from "@/components/claims-chart"
import { useI18n } from "@/components/i18n-provider"
import { endpoints, wsManager } from "@/lib/api"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { TrendingUp, AlertTriangle, CheckCircle, MapPin, FileText, Users, Cpu } from "lucide-react"

interface DashboardStats {
  claimsProcessed: number
  conflictsDetected: number
  villagesMapped: number
  aiProcessingStatus: "active" | "idle" | "processing"
  claimsTrend: number
  conflictsTrend: number
  villagesTrend: number
  recentActivity: Array<{
    id: string
    type: "claim" | "conflict" | "village" | "ocr"
    message: string
    timestamp: string
    status: "success" | "warning" | "error"
  }>
  chartData: Array<{
    village: string
    claims: number
    processed: number
    pending: number
  }>
}

export default function Dashboard() {
  const { t } = useI18n()
  const [stats, setStats] = useState<DashboardStats>({
    claimsProcessed: 0,
    conflictsDetected: 0,
    villagesMapped: 0,
    aiProcessingStatus: "idle",
    claimsTrend: 0,
    conflictsTrend: 0,
    villagesTrend: 0,
    recentActivity: [],
    chartData: [],
  })
  const [isLoading, setIsLoading] = useState(true)
  const [notifications, setNotifications] = useState<Array<any>>([])

  // Load dashboard data
  useEffect(() => {
    const loadDashboardData = async () => {
      try {
        const response = await endpoints.getStats()
        setStats(response.data)
      } catch (error) {
        console.error("[Dashboard] Failed to load stats:", error)
        // Set demo data for development
        setStats({
          claimsProcessed: 1247,
          conflictsDetected: 23,
          villagesMapped: 156,
          aiProcessingStatus: "active",
          claimsTrend: 12.5,
          conflictsTrend: -8.2,
          villagesTrend: 15.3,
          recentActivity: [
            {
              id: "1",
              type: "claim",
              message: "New land claim submitted for Village Khargone",
              timestamp: "2 minutes ago",
              status: "success",
            },
            {
              id: "2",
              type: "conflict",
              message: "Boundary dispute detected in Sector 7",
              timestamp: "5 minutes ago",
              status: "warning",
            },
            {
              id: "3",
              type: "ocr",
              message: "Document processing completed for Claim #1247",
              timestamp: "8 minutes ago",
              status: "success",
            },
          ],
          chartData: [
            { village: "Khargone", claims: 45, processed: 42, pending: 3 },
            { village: "Mandla", claims: 38, processed: 35, pending: 3 },
            { village: "Balaghat", claims: 52, processed: 48, pending: 4 },
            { village: "Seoni", claims: 29, processed: 27, pending: 2 },
            { village: "Chhindwara", claims: 41, processed: 39, pending: 2 },
          ],
        })
      } finally {
        setIsLoading(false)
      }
    }

    loadDashboardData()
  }, [])

  // WebSocket real-time updates
  useEffect(() => {
    wsManager.connect()

    const handleStatsUpdate = (data: any) => {
      setStats((prev) => ({ ...prev, ...data }))
    }

    const handleNewNotification = (notification: any) => {
      setNotifications((prev) => [notification, ...prev.slice(0, 9)])
    }

    wsManager.subscribe("stats_update", handleStatsUpdate)
    wsManager.subscribe("new_notification", handleNewNotification)

    return () => {
      wsManager.unsubscribe("stats_update", handleStatsUpdate)
      wsManager.unsubscribe("new_notification", handleNewNotification)
    }
  }, [])

  const handleVoiceSearch = (query: string) => {
    console.log("[Dashboard] Voice search:", query)
    // Implement voice search logic here
  }

  return (
    <div className="min-h-screen bg-background">
      <TopNav />

      <main className="container mx-auto px-4 py-6 space-y-6">
        {/* Page header with voice search */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-foreground text-balance">{t("dashboard.title")}</h1>
            <p className="text-muted-foreground text-pretty">
              Real-time insights and analytics for land rights management
            </p>
          </div>
          <VoiceSearch onSearch={handleVoiceSearch} />
        </div>

        {/* KPI Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <KpiCard
            title={t("dashboard.claims")}
            value={stats.claimsProcessed}
            trend={stats.claimsTrend}
            icon={FileText}
            isLoading={isLoading}
            color="primary"
          />
          <KpiCard
            title={t("dashboard.conflicts")}
            value={stats.conflictsDetected}
            trend={stats.conflictsTrend}
            icon={AlertTriangle}
            isLoading={isLoading}
            color="destructive"
          />
          <KpiCard
            title={t("dashboard.villages")}
            value={stats.villagesMapped}
            trend={stats.villagesTrend}
            icon={MapPin}
            isLoading={isLoading}
            color="accent"
          />
          <KpiCard
            title={t("dashboard.ai_status")}
            value={stats.aiProcessingStatus}
            icon={Cpu}
            isLoading={isLoading}
            color="secondary"
            isStatus
          />
        </div>

        {/* Charts and Activity Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Claims Chart */}
          <div className="lg:col-span-2">
            <Card className="h-full">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <TrendingUp className="h-5 w-5 text-primary" />
                  Claims by Village
                </CardTitle>
              </CardHeader>
              <CardContent>
                <ClaimsChart data={stats.chartData} isLoading={isLoading} />
              </CardContent>
            </Card>
          </div>

          {/* Recent Activity */}
          <Card className="h-full">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Users className="h-5 w-5 text-accent" />
                Live Activity
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {stats.recentActivity.length > 0 ? (
                stats.recentActivity.map((activity) => <NotificationCard key={activity.id} notification={activity} />)
              ) : (
                <div className="text-center py-8 text-muted-foreground">
                  <Users className="h-8 w-8 mx-auto mb-2 opacity-50" />
                  <p className="text-sm">No recent activity</p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Real-time Notifications */}
        {notifications.length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <CheckCircle className="h-5 w-5 text-primary" />
                Real-time Updates
                <Badge variant="secondary" className="ml-auto">
                  {notifications.length}
                </Badge>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {notifications.slice(0, 5).map((notification, index) => (
                  <NotificationCard key={index} notification={notification} />
                ))}
              </div>
            </CardContent>
          </Card>
        )}
      </main>
    </div>
  )
}
