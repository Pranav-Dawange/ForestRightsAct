import { render, screen } from "@testing-library/react"
import { KpiCard } from "@/components/kpi-card"
import { FileText } from "lucide-react"

describe("KpiCard", () => {
  it("renders KPI card with title and value", () => {
    render(<KpiCard title="Test KPI" value={100} trend={5.2} icon={FileText} color="primary" isLoading={false} />)

    expect(screen.getByText("Test KPI")).toBeInTheDocument()
    expect(screen.getByText("100")).toBeInTheDocument()
    expect(screen.getByText("5.2%")).toBeInTheDocument()
  })

  it("shows loading state", () => {
    render(<KpiCard title="Test KPI" value={0} icon={FileText} color="primary" isLoading={true} />)

    expect(screen.getByTestId("skeleton")).toBeInTheDocument()
  })

  it("handles status values", () => {
    render(
      <KpiCard title="AI Status" value="active" icon={FileText} color="primary" isLoading={false} isStatus={true} />,
    )

    expect(screen.getByText("Active")).toBeInTheDocument()
  })
})
