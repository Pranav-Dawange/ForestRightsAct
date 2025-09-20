"use client"
import { Badge } from "@/components/ui/badge"
import { FileText, AlertTriangle, MapPin, Scan, CheckCircle, Clock } from "lucide-react"
import { cn } from "@/lib/utils"

interface NotificationCardProps {
  notification: {
    id?: string
    type: "claim" | "conflict" | "village" | "ocr"
    message: string
    timestamp: string
    status: "success" | "warning" | "error"
  }
}

export function NotificationCard({ notification }: NotificationCardProps) {
  const getIcon = (type: string) => {
    switch (type) {
      case "claim":
        return FileText
      case "conflict":
        return AlertTriangle
      case "village":
        return MapPin
      case "ocr":
        return Scan
      default:
        return CheckCircle
    }
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case "success":
        return "text-green-600 bg-green-50 dark:bg-green-950/20"
      case "warning":
        return "text-yellow-600 bg-yellow-50 dark:bg-yellow-950/20"
      case "error":
        return "text-red-600 bg-red-50 dark:bg-red-950/20"
      default:
        return "text-blue-600 bg-blue-50 dark:bg-blue-950/20"
    }
  }

  const Icon = getIcon(notification.type)

  return (
    <div className="flex items-start gap-3 p-3 rounded-lg border border-border/50 bg-card/50 hover:bg-card/80 transition-colors">
      <div className={cn("p-2 rounded-lg", getStatusColor(notification.status))}>
        <Icon className="h-4 w-4" />
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium text-foreground text-pretty">{notification.message}</p>
        <div className="flex items-center gap-2 mt-1">
          <div className="flex items-center gap-1 text-xs text-muted-foreground">
            <Clock className="h-3 w-3" />
            {notification.timestamp}
          </div>
          <Badge variant="outline" className="text-xs capitalize">
            {notification.type}
          </Badge>
        </div>
      </div>
    </div>
  )
}
