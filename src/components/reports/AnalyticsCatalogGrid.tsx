import './reports.css'
import { Link } from 'wouter'
import type { LearnerScriptDetailDto, LearnerScriptListDto } from '../../types/reports.ts'

interface AnalyticsCatalogGridProps {
  catalog: LearnerScriptListDto | null
  detail: LearnerScriptDetailDto | null
}

export function AnalyticsCatalogGrid({ catalog, detail }: AnalyticsCatalogGridProps) {
  const rows =
    detail && detail.rows.length > 0
      ? detail.rows.map((r) => ({
          key: String(r.key ?? ''),
          title: String(r.title ?? ''),
          reportType: String(r.reportType ?? ''),
          description: typeof r.description === 'string' ? r.description : '',
        }))
      : (catalog?.reports ?? []).map((item) => ({
          key: item.key,
          title: item.title,
          reportType: item.reportType,
          description: item.description ?? '',
        }))

  return (
    <section className="sf-stack" aria-label="Configured analytics reports">
      <div className="rep-table-wrap rep-sheet-wrap">
        <table className="rep-table rep-sheet-table">
          <caption>Active analytics catalog definitions</caption>
          <thead>
            <tr>
              <th scope="col">Report key</th>
              <th scope="col">Title</th>
              <th scope="col">Type</th>
              <th scope="col">Description</th>
              <th scope="col" className="rep-num">Action</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.key}>
                <td>
                  <strong>{row.key}</strong>
                </td>
                <td>{row.title}</td>
                <td>{row.reportType}</td>
                <td>{row.description || '-'}</td>
                <td className="rep-num">
                  <Link href={`/reports/analytics/${row.key}`}>Open report</Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  )
}
