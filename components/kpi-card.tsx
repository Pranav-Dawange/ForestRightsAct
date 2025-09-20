"use client"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Skeleton } from "@/components/ui/skeleton"
import { TrendingUp, TrendingDown, type LucideIcon } from "lucide-react"
import { cn } from "@/lib/utils"

interface KpiCardProps {
  title: string
  value: number | string
  trend?: number
  icon: LucideIcon
  isLoading?: boolean
  color?: "primary" | "secondary" | "accent" | "destructive"
  isStatus?: boolean
}

export function KpiCard({ title, value, trend, icon: Icon, isLoading, color = "primary", isStatus }: KpiCardProps) {
  if (isLoading) {
    return (
      <Card className="relative overflow-hidden">
        <CardContent className="p-6">
          <div className="flex items-center justify-between">
            <div className="space-y-2">
              <Skeleton className="h-4 w-24" />
              <Skeleton className="h-8 w-16" />
            </div>
            <Skeleton className="h-8 w-8 rounded-lg" />
          </div>
          {trend !== undefined && <Skeleton className="h-4 w-20 mt-4" />}
        </CardContent>
      </Card>
    )
  }

  const colorClasses = {
    primary: "text-primary bg-primary/10",
    secondary: "text-secondary bg-secondary/10",
    accent: "text-accent bg-accent/10",
    destructive: "text-destructive bg-destructive/10",
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case "active":
        return "bg-green-500/10 text-green-600 dark:text-green-400"
      case "processing":
        return "bg-yellow-500/10 text-yellow-600 dark:text-yellow-400"
      default:
        return "bg-gray-500/10 text-gray-600 dark:text-gray-400"
    }
  }

  const formatValue = (val: number | string) => {
    if (typeof val === "number") {
      return val.toLocaleString()
    }
    return val
  }

  const formatStatus = (status: string) => {
    return status.charAt(0).toUpperCase() + status.slice(1)
  }

  return (
    <Card className="relative overflow-hidden hover:shadow-lg transition-all duration-200 border-border/50">
      <CardContent className="p-6">
        <div className="flex items-center justify-between">
          <div className="space-y-2">
            <p className="text-sm font-medium text-muted-foreground text-balance">{title}</p>
            <div className="flex items-baseline gap-2">
              <p className="text-2xl font-bold text-foreground">
                {isStatus ? formatStatus(value as string) : formatValue(value)}
              </p>
              {isStatus && (
                <Badge variant="outline" className={cn("text-xs", getStatusColor(value as string))}>
                  Live
                </Badge>
              )}
            </div>
          </div>
          <div className={cn("p-3 rounded-lg", colorClasses[color])}>
            <Icon className="h-5 w-5" />
          </div>
        </div>

        {trend !== undefined && !isStatus && (
          <div className="flex items-center gap-1 mt-4">
            {trend > 0 ? (
              <TrendingUp className="h-3 w-3 text-green-600" />
            ) : (
              <TrendingDown className="h-3 w-3 text-red-600" />
            )}
            <span className={cn("text-xs font-medium", trend > 0 ? "text-green-600" : "text-red-600")}>
              {Math.abs(trend)}%
            </span>
            <span className="text-xs text-muted-foreground">from last month</span>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
