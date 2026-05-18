import { ReactNode } from 'react'
import { TableSkeleton } from './LoadingSkeleton'

interface Column<T> {
  key: string
  title: string
  render?: (value: unknown, record: T) => ReactNode
}

interface DataTableProps<T> {
  columns: Column<T>[]
  data: T[]
  loading?: boolean
  rowKey?: string
  emptyText?: string
}

export default function DataTable<T extends object>({
  columns,
  data,
  loading = false,
  rowKey = 'id',
  emptyText = '暂无数据',
}: DataTableProps<T>) {
  if (loading) {
    return <TableSkeleton rows={5} />
  }

  return (
    <div className="bg-white rounded-xl shadow-sm overflow-hidden">
      <table className="w-full">
        <thead className="bg-gray-50 border-b">
          <tr>
            {columns.map((col) => (
              <th
                key={col.key}
                className="px-4 py-3 text-left text-sm font-semibold text-gray-700"
              >
                {col.title}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-100">
          {data.length === 0 ? (
            <tr>
              <td
                colSpan={columns.length}
                className="px-4 py-12 text-center text-gray-500"
              >
                {emptyText}
              </td>
            </tr>
          ) : (
            data.map((record, index) => {
              const rec = record as Record<string, unknown>
              return (
                <tr
                  key={String(rec[rowKey] ?? index)}
                  className="hover:bg-gray-50 transition-colors"
                >
                  {columns.map((col) => (
                    <td key={col.key} className="px-4 py-3 text-sm text-gray-600">
                      {col.render
                        ? col.render(rec[col.key], record)
                        : String(rec[col.key] ?? '-')}
                    </td>
                  ))}
                </tr>
              )
            })
          )}
        </tbody>
      </table>
    </div>
  )
}

