"use client"
import { useState, useEffect, useMemo } from "react"
import { TopNav } from "@/components/top-nav"
import { DataTable } from "@/components/data-table"
import { VoiceSearch } from "@/components/voice-search"
import { useI18n } from "@/components/i18n-provider"
import { endpoints } from "@/lib/api"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { DatePickerWithRange } from "@/components/date-picker-range"
import { Skeleton } from "@/components/ui/skeleton"
import { Alert, AlertDescription } from "@/components/ui/alert"
import {
  BarChart3,
  Download,
  FileText,
  Filter,
  Search,
  Calendar,
  MapPin,
  Users,
  AlertCircle,
  CheckCircle,
  Clock,
  Loader2,
} from "lucide-react"
import type { DateRange } from "react-day-picker"

interface ClaimRecord {
  id: string
  claimantName: string
  village: string
  district: string
  area: number
  status: "pending" | "approved" | "rejected" | "under_review"
  submissionDate: string
  lastUpdated: string
  officer: string
  documents: number
  blockchainVerified: boolean
}

export default function ReportsPage() {
  const { t } = useI18n()
  const [data, setData] = useState<ClaimRecord[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState("")
  const [statusFilter, setStatusFilter] = useState<string>("all")
  const [districtFilter, setDistrictFilter] = useState<string>("all")
  const [dateRange, setDateRange] = useState<DateRange | undefined>()
  const [isExporting, setIsExporting] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  // Load reports data
  useEffect(() => {
    const loadReports = async () => {
      try {
        setIsLoading(true)
        const params = {
          search: searchQuery,
          status: statusFilter !== "all" ? statusFilter : undefined,
          district: districtFilter !== "all" ? districtFilter : undefined,
          startDate: dateRange?.from?.toISOString(),
          endDate: dateRange?.to?.toISOString(),
        }
        const response = await endpoints.getReports(params)
        setData(response.data)
        setError(null)
      } catch (err) {
        console.error("[Reports] Failed to load data:", err)
        setError("Failed to load reports data")
        // Set demo data for development
        setData([
          {
            id: "CLM-2025-001",
            claimantName: "Ramesh Kumar Singh",
            village: "Khargone",
            district: "Khargone",
            area: 2.5,
            status: "approved",
            submissionDate: "2025-01-15",
            lastUpdated: "2025-01-20",
            officer: "Dr. Priya Sharma",
            documents: 3,
            blockchainVerified: true,
          },
          {
            id: "CLM-2025-002",
            claimantName: "Sunita Devi",
            village: "Mandla",
            district: "Mandla",
            area: 1.8,
            status: "pending",
            submissionDate: "2025-01-18",
            lastUpdated: "2025-01-18",
            officer: "Rajesh Patel",
            documents: 2,
            blockchainVerified: false,
          },
          {
            id: "CLM-2025-003",
            claimantName: "Mohan Lal Verma",
            village: "Balaghat",
            district: "Balaghat",
            area: 3.2,
            status: "under_review",
            submissionDate: "2025-01-12",
            lastUpdated: "2025-01-19",
            officer: "Dr. Priya Sharma",
            documents: 4,
            blockchainVerified: true,
          },
          {
            id: "CLM-2025-004",
            claimantName: "Kamala Bai",
            village: "Seoni",
            district: "Seoni",
            area: 1.2,
            status: "rejected",
            submissionDate: "2025-01-10",
            lastUpdated: "2025-01-16",
            officer: "Amit Kumar",
            documents: 1,
            blockchainVerified: false,
          },
          {
            id: "CLM-2025-005",
            claimantName: "Govind Prasad",
            village: "Chhindwara",
            district: "Chhindwara",
            area: 4.1,
            status: "approved",
            submissionDate: "2025-01-08",
            lastUpdated: "2025-01-14",
            officer: "Rajesh Patel",
            documents: 5,
            blockchainVerified: true,
          },
        ])
      } finally {
        setIsLoading(false)
      }
    }

    loadReports()
  }, [searchQuery, statusFilter, districtFilter, dateRange])

  // Filter data based on search and filters
  const filteredData = useMemo(() => {
    return data.filter((record) => {
      const matchesSearch =
        !searchQuery ||
        record.claimantName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        record.village.toLowerCase().includes(searchQuery.toLowerCase()) ||
        record.id.toLowerCase().includes(searchQuery.toLowerCase())

      const matchesStatus = statusFilter === "all" || record.status === statusFilter
      const matchesDistrict = districtFilter === "all" || record.district === districtFilter

      return matchesSearch && matchesStatus && matchesDistrict
    })
  }, [data, searchQuery, statusFilter, districtFilter])

  // Get unique districts for filter
  const districts = useMemo(() => {
    const uniqueDistricts = [...new Set(data.map((record) => record.district))]
    return uniqueDistricts.sort()
  }, [data])

  // Handle voice search
  const handleVoiceSearch = (query: string) => {
    setSearchQuery(query)
  }

  // Export functions
  const handleExport = async (format: "csv" | "pdf") => {
    try {
      setIsExporting(format)
      const params = {
        search: searchQuery,
        status: statusFilter !== "all" ? statusFilter : undefined,
        district: districtFilter !== "all" ? districtFilter : undefined,
        startDate: dateRange?.from?.toISOString(),
        endDate: dateRange?.to?.toISOString(),
      }

      const response = await endpoints.exportReports(format, params)

      // Create download link
      const url = window.URL.createObjectURL(new Blob([response.data]))
      const link = document.createElement("a")
      link.href = url
      link.setAttribute("download", `fra-atlas-reports-${new Date().toISOString().split("T")[0]}.${format}`)
      document.body.appendChild(link)
      link.click()
      link.remove()
      window.URL.revokeObjectURL(url)
    } catch (error) {
      console.error(`[Reports] ${format.toUpperCase()} export failed:`, error)
      // Mock download for demo
      const mockData =
        format === "csv"
          ? "ID,Claimant,Village,District,Area,Status,Submission Date\n" +
            filteredData
              .map(
                (r) => `${r.id},${r.claimantName},${r.village},${r.district},${r.area},${r.status},${r.submissionDate}`,
              )
              .join("\n")
          : "PDF export would contain formatted report data"

      const blob = new Blob([mockData], { type: format === "csv" ? "text/csv" : "application/pdf" })
      const url = window.URL.createObjectURL(blob)
      const link = document.createElement("a")
      link.href = url
      link.download = `fra-atlas-reports-${new Date().toISOString().split("T")[0]}.${format}`
      link.click()
      window.URL.revokeObjectURL(url)
    } finally {
      setIsExporting(null)
    }
  }

  // Table columns configuration
  const columns = [
    {
      key: "id",
      header: "Claim ID",
      sortable: true,
      render: (value: string) => <code className="text-xs bg-muted px-2 py-1 rounded font-mono">{value}</code>,
    },
    {
      key: "claimantName",
      header: "Claimant Name",
      sortable: true,
    },
    {
      key: "village",
      header: "Village",
      sortable: true,
      render: (value: string) => (
        <div className="flex items-center gap-1">
          <MapPin className="h-3 w-3 text-muted-foreground" />
          {value}
        </div>
      ),
    },
    {
      key: "district",
      header: "District",
      sortable: true,
    },
    {
      key: "area",
      header: "Area (Hectares)",
      sortable: true,
      render: (value: number) => `${value} ha`,
    },
    {
      key: "status",
      header: "Status",
      sortable: true,
      render: (value: string) => {
        const colors = {
          approved: "bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-400",
          pending: "bg-yellow-100 text-yellow-800 dark:bg-yellow-900/20 dark:text-yellow-400",
          rejected: "bg-red-100 text-red-800 dark:bg-red-900/20 dark:text-red-400",
          under_review: "bg-blue-100 text-blue-800 dark:bg-blue-900/20 dark:text-blue-400",
        }
        return (
          <Badge className={colors[value as keyof typeof colors] || colors.pending}>
            {value.replace("_", " ").toUpperCase()}
          </Badge>
        )
      },
    },
    {
      key: "submissionDate",
      header: "Submitted",
      sortable: true,
      render: (value: string) => new Date(value).toLocaleDateString(),
    },
    {
      key: "officer",
      header: "Reviewing Officer",
      sortable: true,
    },
    {
      key: "blockchainVerified",
      header: "Verified",
      render: (value: boolean) =>
        value ? <CheckCircle className="h-4 w-4 text-green-600" /> : <Clock className="h-4 w-4 text-yellow-600" />,
    },
  ]

  return (
    <div className="min-h-screen bg-background">
      <TopNav />

      <main className="container mx-auto px-4 py-6 space-y-6">
        {/* Page Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-foreground text-balance">{t("reports.title")}</h1>
            <p className="text-muted-foreground text-pretty">
              Comprehensive land rights claims data with advanced filtering and export capabilities
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Button onClick={() => handleExport("csv")} disabled={isExporting === "csv"} variant="outline" size="sm">
              {isExporting === "csv" ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                <Download className="mr-2 h-4 w-4" />
              )}
              Export CSV
            </Button>
            <Button onClick={() => handleExport("pdf")} disabled={isExporting === "pdf"} variant="outline" size="sm">
              {isExporting === "pdf" ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                <FileText className="mr-2 h-4 w-4" />
              )}
              Export PDF
            </Button>
          </div>
        </div>

        {/* Filters Card */}
        <Card>
          <CardHeader className="pb-4">
            <CardTitle className="flex items-center gap-2 text-lg">
              <Filter className="h-5 w-5 text-primary" />
              Filters & Search
            </CardTitle>
            <CardDescription>Filter and search through land rights claims data</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {/* Search and Voice */}
            <div className="flex flex-col sm:flex-row gap-4">
              <div className="flex-1">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    placeholder="Search by claimant name, village, or claim ID..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="pl-10 bg-background/50 border-border/50 focus:border-primary focus:ring-primary/20"
                  />
                </div>
              </div>
              <VoiceSearch onSearch={handleVoiceSearch} />
            </div>

            {/* Filter Controls */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="space-y-2">
                <label className="text-sm font-medium">Status</label>
                <Select value={statusFilter} onValueChange={setStatusFilter}>
                  <SelectTrigger className="bg-background/50 border-border/50">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Status</SelectItem>
                    <SelectItem value="pending">Pending</SelectItem>
                    <SelectItem value="approved">Approved</SelectItem>
                    <SelectItem value="rejected">Rejected</SelectItem>
                    <SelectItem value="under_review">Under Review</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium">District</label>
                <Select value={districtFilter} onValueChange={setDistrictFilter}>
                  <SelectTrigger className="bg-background/50 border-border/50">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Districts</SelectItem>
                    {districts.map((district) => (
                      <SelectItem key={district} value={district}>
                        {district}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2 sm:col-span-2">
                <label className="text-sm font-medium flex items-center gap-1">
                  <Calendar className="h-4 w-4" />
                  Date Range
                </label>
                <DatePickerWithRange date={dateRange} setDate={setDateRange} />
              </div>
            </div>

            {/* Active Filters Summary */}
            {(searchQuery || statusFilter !== "all" || districtFilter !== "all" || dateRange) && (
              <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-border/50">
                <span className="text-sm text-muted-foreground">Active filters:</span>
                {searchQuery && (
                  <Badge variant="secondary" className="text-xs">
                    Search: "{searchQuery}"
                  </Badge>
                )}
                {statusFilter !== "all" && (
                  <Badge variant="secondary" className="text-xs">
                    Status: {statusFilter}
                  </Badge>
                )}
                {districtFilter !== "all" && (
                  <Badge variant="secondary" className="text-xs">
                    District: {districtFilter}
                  </Badge>
                )}
                {dateRange && (
                  <Badge variant="secondary" className="text-xs">
                    Date Range: {dateRange.from?.toLocaleDateString()} - {dateRange.to?.toLocaleDateString()}
                  </Badge>
                )}
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setSearchQuery("")
                    setStatusFilter("all")
                    setDistrictFilter("all")
                    setDateRange(undefined)
                  }}
                  className="text-xs h-6 px-2"
                >
                  Clear All
                </Button>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Error Alert */}
        {error && (
          <Alert variant="destructive">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        {/* Data Table */}
        <Card>
          <CardHeader className="pb-4">
            <div className="flex items-center justify-between">
              <CardTitle className="flex items-center gap-2">
                <BarChart3 className="h-5 w-5 text-primary" />
                Claims Data
                <Badge variant="secondary" className="ml-2">
                  {filteredData.length} records
                </Badge>
              </CardTitle>
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <Users className="h-4 w-4" />
                {filteredData.length} of {data.length} claims
              </div>
            </div>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="space-y-4">
                <Skeleton className="h-10 w-full" />
                <Skeleton className="h-8 w-full" />
                <Skeleton className="h-8 w-full" />
                <Skeleton className="h-8 w-full" />
                <Skeleton className="h-8 w-full" />
              </div>
            ) : (
              <DataTable data={filteredData} columns={columns} />
            )}
          </CardContent>
        </Card>
      </main>
    </div>
  )
}
