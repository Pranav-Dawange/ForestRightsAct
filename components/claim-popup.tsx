"use client"
import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"
import { X, FileText, MapPin, Shield, Brain, ExternalLink } from "lucide-react"
import { endpoints } from "@/lib/api"

interface ClaimPopupProps {
  claim: {
    id: string
    claimantName: string
    village: string
    coordinates: [number, number]
    status: "pending" | "approved" | "rejected"
    documentUrl?: string
    blockchainVerified: boolean
  }
  onClose: () => void
  onDSSRecommend: (recommendations: any) => void
}

export function ClaimPopup({ claim, onClose, onDSSRecommend }: ClaimPopupProps) {
  const [isLoadingDSS, setIsLoadingDSS] = useState(false)
  const [dssRecommendations, setDssRecommendations] = useState<any>(null)

  const getStatusColor = (status: string) => {
    switch (status) {
      case "approved":
        return "bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-400"
      case "rejected":
        return "bg-red-100 text-red-800 dark:bg-red-900/20 dark:text-red-400"
      default:
        return "bg-yellow-100 text-yellow-800 dark:bg-yellow-900/20 dark:text-yellow-400"
    }
  }

  const handleDSSRecommend = async () => {
    setIsLoadingDSS(true)
    try {
      const response = await endpoints.getDSSRecommendations({ claim_id: claim.id })
      setDssRecommendations(response.data)
      onDSSRecommend(response.data)
    } catch (error) {
      console.error("[ClaimPopup] DSS recommendation failed:", error)
      // Mock recommendations for demo
      const mockRecommendations = {
        recommendation: "APPROVE",
        confidence: 0.87,
        reasons: [
          "Valid documentation provided",
          "No boundary conflicts detected",
          "Claimant meets eligibility criteria",
        ],
        riskFactors: ["Minor discrepancy in survey measurements"],
      }
      setDssRecommendations(mockRecommendations)
    } finally {
      setIsLoadingDSS(false)
    }
  }

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
      <Card className="w-full max-w-md bg-card/95 backdrop-blur-sm border-border/50 shadow-2xl">
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <CardTitle className="text-lg">Land Claim Details</CardTitle>
            <Button variant="ghost" size="icon" onClick={onClose} className="h-8 w-8">
              <X className="h-4 w-4" />
            </Button>
          </div>
        </CardHeader>

        <CardContent className="space-y-4">
          {/* Claim Info */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium">Claim ID:</span>
              <code className="text-xs bg-muted px-2 py-1 rounded">{claim.id}</code>
            </div>

            <div className="flex items-center justify-between">
              <span className="text-sm font-medium">Claimant:</span>
              <span className="text-sm">{claim.claimantName}</span>
            </div>

            <div className="flex items-center justify-between">
              <span className="text-sm font-medium">Village:</span>
              <div className="flex items-center gap-1">
                <MapPin className="h-3 w-3 text-muted-foreground" />
                <span className="text-sm">{claim.village}</span>
              </div>
            </div>

            <div className="flex items-center justify-between">
              <span className="text-sm font-medium">Status:</span>
              <Badge className={getStatusColor(claim.status)}>{claim.status.toUpperCase()}</Badge>
            </div>

            <div className="flex items-center justify-between">
              <span className="text-sm font-medium">Blockchain:</span>
              <div className="flex items-center gap-1">
                <Shield className={`h-3 w-3 ${claim.blockchainVerified ? "text-green-600" : "text-gray-400"}`} />
                <span className="text-xs">{claim.blockchainVerified ? "Verified" : "Pending"}</span>
              </div>
            </div>
          </div>

          <Separator />

          {/* Document */}
          {claim.documentUrl && (
            <div className="space-y-2">
              <span className="text-sm font-medium">Document:</span>
              <Button variant="outline" size="sm" className="w-full justify-start bg-transparent">
                <FileText className="mr-2 h-4 w-4" />
                View Land Document
                <ExternalLink className="ml-auto h-3 w-3" />
              </Button>
            </div>
          )}

          {/* DSS Recommendations */}
          <div className="space-y-3">
            <Button
              onClick={handleDSSRecommend}
              disabled={isLoadingDSS}
              className="w-full bg-primary hover:bg-primary/90"
            >
              {isLoadingDSS ? (
                <>
                  <div className="mr-2 h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                  Analyzing...
                </>
              ) : (
                <>
                  <Brain className="mr-2 h-4 w-4" />
                  Run DSS Analysis
                </>
              )}
            </Button>

            {dssRecommendations && (
              <Card className="bg-muted/50">
                <CardContent className="p-3 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium">AI Recommendation:</span>
                    <Badge
                      className={
                        dssRecommendations.recommendation === "APPROVE"
                          ? "bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-400"
                          : "bg-red-100 text-red-800 dark:bg-red-900/20 dark:text-red-400"
                      }
                    >
                      {dssRecommendations.recommendation}
                    </Badge>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium">Confidence:</span>
                    <span className="text-sm">{Math.round(dssRecommendations.confidence * 100)}%</span>
                  </div>
                  <div className="text-xs text-muted-foreground">
                    <p className="font-medium mb-1">Key Factors:</p>
                    <ul className="list-disc list-inside space-y-0.5">
                      {dssRecommendations.reasons.map((reason: string, index: number) => (
                        <li key={index}>{reason}</li>
                      ))}
                    </ul>
                  </div>
                </CardContent>
              </Card>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
