"use client"
import { useState, useCallback, useEffect } from "react"
import { useDropzone } from "react-dropzone"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Progress } from "@/components/ui/progress"
import { Badge } from "@/components/ui/badge"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { useI18n } from "@/components/i18n-provider"
import { endpoints, wsManager } from "@/lib/api"
import {
  X,
  Upload,
  FileText,
  ImageIcon,
  AlertCircle,
  CheckCircle,
  Loader2,
  Languages,
  Scan,
  Brain,
  Zap,
} from "lucide-react"

interface OcrUploadProps {
  onClose: () => void
  onUploadComplete: (document: any) => void
  onUploadUpdate: (documentId: string, updates: any) => void
}

interface UploadFile {
  file: File
  id: string
  progress: number
  status: "pending" | "uploading" | "processing" | "completed" | "failed"
  extractedText?: string
  entities?: any
  confidence?: number
  error?: string
}

export function OcrUpload({ onClose, onUploadComplete, onUploadUpdate }: OcrUploadProps) {
  const { t } = useI18n()
  const [files, setFiles] = useState<UploadFile[]>([])
  const [selectedLanguage, setSelectedLanguage] = useState("auto")
  const [isProcessing, setIsProcessing] = useState(false)

  const languages = [
    { code: "auto", name: "Auto Detect", flag: "🌐" },
    { code: "en", name: "English", flag: "🇺🇸" },
    { code: "hi", name: "हिंदी", flag: "🇮🇳" },
    { code: "te", name: "తెలుగు", flag: "🇮🇳" },
    { code: "or", name: "ଓଡ଼ିଆ", flag: "🇮🇳" },
  ]

  // WebSocket listeners for real-time updates
  useEffect(() => {
    const handleOcrProgress = (data: any) => {
      setFiles((prev) =>
        prev.map((file) =>
          file.id === data.fileId
            ? {
                ...file,
                progress: data.progress,
                status: data.status,
                extractedText: data.extractedText,
                entities: data.entities,
                confidence: data.confidence,
                error: data.error,
              }
            : file,
        ),
      )

      // Notify parent component
      if (data.status === "completed") {
        onUploadUpdate(data.fileId, {
          status: "completed",
          extractedText: data.extractedText,
          entities: data.entities,
          confidence: data.confidence,
        })
      }
    }

    wsManager.subscribe("ocr_progress", handleOcrProgress)
    return () => wsManager.unsubscribe("ocr_progress", handleOcrProgress)
  }, [onUploadUpdate])

  const onDrop = useCallback((acceptedFiles: File[]) => {
    const newFiles = acceptedFiles.map((file) => ({
      file,
      id: `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      progress: 0,
      status: "pending" as const,
    }))
    setFiles((prev) => [...prev, ...newFiles])
  }, [])

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      "image/*": [".jpg", ".jpeg", ".png", ".bmp", ".tiff"],
      "application/pdf": [".pdf"],
    },
    maxSize: 10 * 1024 * 1024, // 10MB
    multiple: true,
  })

  const removeFile = (fileId: string) => {
    setFiles((prev) => prev.filter((f) => f.id !== fileId))
  }

  const startProcessing = async () => {
    if (files.length === 0) return

    setIsProcessing(true)

    for (const uploadFile of files) {
      if (uploadFile.status !== "pending") continue

      try {
        // Update status to uploading
        setFiles((prev) => prev.map((f) => (f.id === uploadFile.id ? { ...f, status: "uploading" as const } : f)))

        const formData = new FormData()
        formData.append("file", uploadFile.file)
        formData.append("language", selectedLanguage)
        formData.append("fileId", uploadFile.id)

        // Upload with progress tracking
        await endpoints.uploadDocument(formData, (progressEvent) => {
          const progress = Math.round((progressEvent.loaded * 100) / (progressEvent.total || 1))
          setFiles((prev) => prev.map((f) => (f.id === uploadFile.id ? { ...f, progress } : f)))
        })

        // Update status to processing
        setFiles((prev) =>
          prev.map((f) => (f.id === uploadFile.id ? { ...f, status: "processing" as const, progress: 100 } : f)),
        )

        // Create document record for parent
        const documentRecord = {
          id: uploadFile.id,
          filename: uploadFile.file.name,
          uploadTime: new Date().toLocaleString(),
          status: "processing" as const,
        }

        onUploadComplete(documentRecord)
      } catch (error) {
        console.error("[OCR Upload] Upload failed:", error)
        setFiles((prev) =>
          prev.map((f) =>
            f.id === uploadFile.id ? { ...f, status: "failed" as const, error: "Upload failed. Please try again." } : f,
          ),
        )
      }
    }

    setIsProcessing(false)
  }

  const getFileIcon = (file: File) => {
    if (file.type.startsWith("image/")) return ImageIcon
    if (file.type === "application/pdf") return FileText
    return FileText
  }

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "uploading":
        return <Loader2 className="h-4 w-4 animate-spin text-blue-600" />
      case "processing":
        return <Brain className="h-4 w-4 animate-pulse text-yellow-600" />
      case "completed":
        return <CheckCircle className="h-4 w-4 text-green-600" />
      case "failed":
        return <AlertCircle className="h-4 w-4 text-red-600" />
      default:
        return <Upload className="h-4 w-4 text-muted-foreground" />
    }
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case "uploading":
        return "bg-blue-100 text-blue-800 dark:bg-blue-900/20 dark:text-blue-400"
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
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
      <Card className="w-full max-w-4xl max-h-[90vh] overflow-y-auto bg-card/95 backdrop-blur-sm border-border/50 shadow-2xl">
        <CardHeader className="pb-4">
          <div className="flex items-center justify-between">
            <CardTitle className="flex items-center gap-2 text-xl">
              <Scan className="h-6 w-6 text-primary" />
              {t("upload.title")}
            </CardTitle>
            <Button variant="ghost" size="icon" onClick={onClose} className="h-8 w-8">
              <X className="h-4 w-4" />
            </Button>
          </div>
        </CardHeader>

        <CardContent className="space-y-6">
          {/* Language Selection */}
          <div className="space-y-2">
            <label className="text-sm font-medium flex items-center gap-2">
              <Languages className="h-4 w-4" />
              OCR Language
            </label>
            <div className="flex flex-wrap gap-2">
              {languages.map((lang) => (
                <Button
                  key={lang.code}
                  variant={selectedLanguage === lang.code ? "default" : "outline"}
                  size="sm"
                  onClick={() => setSelectedLanguage(lang.code)}
                  className="text-xs"
                >
                  <span className="mr-1">{lang.flag}</span>
                  {lang.name}
                </Button>
              ))}
            </div>
          </div>

          {/* File Drop Zone */}
          <div
            {...getRootProps()}
            className={`border-2 border-dashed rounded-lg p-8 text-center cursor-pointer transition-colors ${
              isDragActive
                ? "border-primary bg-primary/5"
                : "border-border/50 hover:border-primary/50 hover:bg-muted/30"
            }`}
          >
            <input {...getInputProps()} />
            <div className="space-y-4">
              <div className="mx-auto w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center">
                <Upload className="h-8 w-8 text-primary" />
              </div>
              <div className="space-y-2">
                <p className="text-lg font-medium">{isDragActive ? "Drop files here..." : t("upload.drag")}</p>
                <p className="text-sm text-muted-foreground">
                  Supports PDF, JPG, PNG, TIFF formats • Max 10MB per file
                </p>
              </div>
            </div>
          </div>

          {/* File List */}
          {files.length > 0 && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-medium">Selected Files ({files.length})</h3>
                <Button
                  onClick={startProcessing}
                  disabled={isProcessing || files.every((f) => f.status !== "pending")}
                  className="bg-primary hover:bg-primary/90"
                >
                  {isProcessing ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      {t("upload.processing")}
                    </>
                  ) : (
                    <>
                      <Zap className="mr-2 h-4 w-4" />
                      Start OCR Processing
                    </>
                  )}
                </Button>
              </div>

              <div className="space-y-3 max-h-60 overflow-y-auto">
                {files.map((uploadFile) => {
                  const FileIcon = getFileIcon(uploadFile.file)
                  return (
                    <Card key={uploadFile.id} className="bg-muted/30">
                      <CardContent className="p-4">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-3 flex-1 min-w-0">
                            <FileIcon className="h-8 w-8 text-muted-foreground flex-shrink-0" />
                            <div className="flex-1 min-w-0">
                              <p className="font-medium text-sm truncate">{uploadFile.file.name}</p>
                              <p className="text-xs text-muted-foreground">
                                {(uploadFile.file.size / 1024 / 1024).toFixed(2)} MB
                              </p>
                            </div>
                          </div>
                          <div className="flex items-center gap-2">
                            {getStatusIcon(uploadFile.status)}
                            <Badge className={getStatusColor(uploadFile.status)}>
                              {uploadFile.status.toUpperCase()}
                            </Badge>
                            {uploadFile.status === "pending" && (
                              <Button
                                variant="ghost"
                                size="icon"
                                onClick={() => removeFile(uploadFile.id)}
                                className="h-6 w-6"
                              >
                                <X className="h-3 w-3" />
                              </Button>
                            )}
                          </div>
                        </div>

                        {/* Progress Bar */}
                        {(uploadFile.status === "uploading" || uploadFile.status === "processing") && (
                          <div className="mt-3 space-y-1">
                            <Progress value={uploadFile.progress} className="h-2" />
                            <p className="text-xs text-muted-foreground">
                              {uploadFile.status === "uploading"
                                ? `Uploading... ${uploadFile.progress}%`
                                : "Processing with AI..."}
                            </p>
                          </div>
                        )}

                        {/* Error Message */}
                        {uploadFile.error && (
                          <Alert variant="destructive" className="mt-3">
                            <AlertCircle className="h-4 w-4" />
                            <AlertDescription>{uploadFile.error}</AlertDescription>
                          </Alert>
                        )}

                        {/* Extracted Text Preview */}
                        {uploadFile.extractedText && (
                          <div className="mt-3 p-3 bg-background/50 rounded border">
                            <p className="text-xs font-medium mb-1">Extracted Text Preview:</p>
                            <p className="text-xs text-muted-foreground line-clamp-3">
                              {uploadFile.extractedText.substring(0, 200)}...
                            </p>
                            {uploadFile.confidence && (
                              <div className="flex items-center gap-2 mt-2">
                                <span className="text-xs text-muted-foreground">Confidence:</span>
                                <div className="flex-1 bg-muted rounded-full h-1">
                                  <div
                                    className="bg-primary h-1 rounded-full transition-all duration-500"
                                    style={{ width: `${uploadFile.confidence * 100}%` }}
                                  />
                                </div>
                                <span className="text-xs font-medium">{Math.round(uploadFile.confidence * 100)}%</span>
                              </div>
                            )}
                          </div>
                        )}
                      </CardContent>
                    </Card>
                  )
                })}
              </div>
            </div>
          )}

          {/* Processing Info */}
          <Alert>
            <Brain className="h-4 w-4" />
            <AlertDescription>
              <strong>AI-Powered OCR:</strong> Our system uses advanced machine learning to extract text and identify
              key entities like claimant names, village locations, and claim IDs from your documents. Processing
              typically takes 30-60 seconds per document.
            </AlertDescription>
          </Alert>
        </CardContent>
      </Card>
    </div>
  )
}
