"use client"
import { useState } from "react"
import { TopNav } from "@/components/top-nav"
import { OcrUpload } from "@/components/ocr-upload"
import { useI18n } from "@/components/i18n-provider"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Upload, FileText, Scan, CheckCircle, Clock, AlertCircle } from "lucide-react"

interface UploadedDocument {
  id: string
  filename: string
  uploadTime: string
  status: "processing" | "completed" | "failed"
  extractedText?: string
  entities?: {
    claimant?: string
    village?: string
    claimId?: string
    area?: string
  }
  confidence?: number
}

export default function UploadPage() {
  const { t } = useI18n()
  const [uploadedDocuments, setUploadedDocuments] = useState<UploadedDocument[]>([])
  const [isModalOpen, setIsModalOpen] = useState(false)

  const handleUploadComplete = (document: UploadedDocument) => {
    setUploadedDocuments((prev) => [document, ...prev])
    setIsModalOpen(false)
  }

  const handleUploadUpdate = (documentId: string, updates: Partial<UploadedDocument>) => {
    setUploadedDocuments((prev) => prev.map((doc) => (doc.id === documentId ? { ...doc, ...updates } : doc)))
  }

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "processing":
        return <Clock className="h-4 w-4 text-yellow-600 animate-pulse" />
      case "completed":
        return <CheckCircle className="h-4 w-4 text-green-600" />
      case "failed":
        return <AlertCircle className="h-4 w-4 text-red-600" />
      default:
        return <FileText className="h-4 w-4 text-muted-foreground" />
    }
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case "processing":
        return "bg-yellow-100 text-yellow-800 dark:bg-yellow-900/20 dark:text-yellow-400"
      case "completed":
        return "bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-400"
      case "failed":
        return "bg-red-100 text-red-800 dark:bg-red-900/20 dark:text-red-400"
      default:
        return "bg-gray-100 text-gray-800 dark:bg-gray-900/20 dark:text-gray-400"
    }
  }

  return (
    <div className="min-h-screen bg-background">
      <TopNav />

      <main className="container mx-auto px-4 py-6 space-y-6">
        {/* Page header */}
        <div className="text-center space-y-2">
          <h1 className="text-3xl font-bold text-foreground text-balance">{t("upload.title")}</h1>
          <p className="text-muted-foreground text-pretty max-w-2xl mx-auto">
            Upload land documents for AI-powered OCR processing and entity extraction. Supports PDF, JPG, PNG formats
            with multi-language recognition.
          </p>
        </div>

        {/* Upload Section */}
        <div className="max-w-4xl mx-auto">
          <Card className="border-dashed border-2 border-border/50 hover:border-primary/50 transition-colors">
            <CardContent className="p-8">
              <div className="text-center space-y-4">
                <div className="mx-auto w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center">
                  <Upload className="h-8 w-8 text-primary" />
                </div>
                <div className="space-y-2">
                  <h3 className="text-lg font-semibold">Upload Land Documents</h3>
                  <p className="text-sm text-muted-foreground">
                    Drag and drop files here, or click to select documents
                  </p>
                </div>
                <button
                  onClick={() => setIsModalOpen(true)}
                  className="inline-flex items-center gap-2 px-6 py-3 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 transition-colors font-medium"
                >
                  <Scan className="h-4 w-4" />
                  Start OCR Processing
                </button>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Processing Queue */}
        {uploadedDocuments.length > 0 && (
          <div className="max-w-4xl mx-auto">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <FileText className="h-5 w-5 text-primary" />
                  Document Processing Queue
                  <Badge variant="secondary" className="ml-auto">
                    {uploadedDocuments.length}
                  </Badge>
                </CardTitle>
                <CardDescription>Real-time OCR processing status and extracted information</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {uploadedDocuments.map((doc) => (
                  <Card key={doc.id} className="bg-muted/30">
                    <CardContent className="p-4">
                      <div className="flex items-start justify-between">
                        <div className="space-y-2 flex-1">
                          <div className="flex items-center gap-2">
                            {getStatusIcon(doc.status)}
                            <span className="font-medium text-sm">{doc.filename}</span>
                            <Badge className={getStatusColor(doc.status)}>{doc.status.toUpperCase()}</Badge>
                          </div>
                          <p className="text-xs text-muted-foreground">Uploaded: {doc.uploadTime}</p>

                          {/* Extracted Entities */}
                          {doc.entities && (
                            <div className="grid grid-cols-2 md:grid-cols-4 gap-2 mt-3">
                              {doc.entities.claimant && (
                                <div className="bg-background/50 p-2 rounded border">
                                  <p className="text-xs text-muted-foreground">Claimant</p>
                                  <p className="text-sm font-medium">{doc.entities.claimant}</p>
                                </div>
                              )}
                              {doc.entities.village && (
                                <div className="bg-background/50 p-2 rounded border">
                                  <p className="text-xs text-muted-foreground">Village</p>
                                  <p className="text-sm font-medium">{doc.entities.village}</p>
                                </div>
                              )}
                              {doc.entities.claimId && (
                                <div className="bg-background/50 p-2 rounded border">
                                  <p className="text-xs text-muted-foreground">Claim ID</p>
                                  <p className="text-sm font-medium">{doc.entities.claimId}</p>
                                </div>
                              )}
                              {doc.entities.area && (
                                <div className="bg-background/50 p-2 rounded border">
                                  <p className="text-xs text-muted-foreground">Area</p>
                                  <p className="text-sm font-medium">{doc.entities.area}</p>
                                </div>
                              )}
                            </div>
                          )}

                          {/* Confidence Score */}
                          {doc.confidence && (
                            <div className="flex items-center gap-2 mt-2">
                              <span className="text-xs text-muted-foreground">Confidence:</span>
                              <div className="flex-1 bg-muted rounded-full h-2">
                                <div
                                  className="bg-primary h-2 rounded-full transition-all duration-500"
                                  style={{ width: `${doc.confidence * 100}%` }}
                                />
                              </div>
                              <span className="text-xs font-medium">{Math.round(doc.confidence * 100)}%</span>
                            </div>
                          )}
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </CardContent>
            </Card>
          </div>
        )}

        {/* OCR Upload Modal */}
        {isModalOpen && (
          <OcrUpload
            onClose={() => setIsModalOpen(false)}
            onUploadComplete={handleUploadComplete}
            onUploadUpdate={handleUploadUpdate}
          />
        )}
      </main>
    </div>
  )
}
