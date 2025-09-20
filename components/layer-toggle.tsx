"use client"
import { Switch } from "@/components/ui/switch"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import { MapPin, FileText, Droplets, Trees } from "lucide-react"

interface LayerToggleProps {
  layer: {
    id: string
    name: string
    visible: boolean
    type: "villages" | "claims" | "water" | "forest"
    color: string
  }
  onToggle: () => void
  isAccessible?: boolean
}

export function LayerToggle({ layer, onToggle, isAccessible }: LayerToggleProps) {
  const getIcon = (type: string) => {
    switch (type) {
      case "villages":
        return MapPin
      case "claims":
        return FileText
      case "water":
        return Droplets
      case "forest":
        return Trees
      default:
        return MapPin
    }
  }

  const Icon = getIcon(layer.type)

  return (
    <div className="flex items-center justify-between p-3 rounded-lg border border-border/50 bg-card/50 hover:bg-card/80 transition-colors">
      <div className="flex items-center gap-3">
        <div className="p-2 rounded-lg bg-background/50">
          <Icon className="h-4 w-4" style={{ color: layer.color }} />
        </div>
        <div className="space-y-1">
          <Label htmlFor={`layer-${layer.id}`} className="text-sm font-medium cursor-pointer">
            {layer.name}
          </Label>
          {layer.visible && (
            <Badge variant="outline" className="text-xs">
              Active
            </Badge>
          )}
        </div>
      </div>
      <Switch
        id={`layer-${layer.id}`}
        checked={layer.visible}
        onCheckedChange={onToggle}
        aria-label={`Toggle ${layer.name} layer`}
        className="data-[state=checked]:bg-primary"
      />
    </div>
  )
}
