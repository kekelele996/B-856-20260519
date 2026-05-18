import clsx from 'clsx'
import { CardSkeleton } from './LoadingSkeleton'

interface StatCardProps {
  title: string
  value: number | string
  icon: string
  color?: 'blue' | 'green' | 'yellow' | 'red' | 'purple'
  loading?: boolean
}

const colorMap = {
  blue: 'from-blue-500 to-blue-600',
  green: 'from-green-500 to-green-600',
  yellow: 'from-amber-500 to-amber-600',
  red: 'from-red-500 to-red-600',
  purple: 'from-purple-500 to-purple-600',
}

export default function StatCard({
  title,
  value,
  icon,
  color = 'blue',
  loading = false,
}: StatCardProps) {
  if (loading) {
    return <CardSkeleton />
  }

  return (
    <div className="bg-white rounded-xl shadow-sm hover:shadow-md transition-shadow p-6">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-gray-500 text-sm mb-1">{title}</p>
          <p className="text-3xl font-bold text-gray-800">{value}</p>
        </div>
        <div
          className={clsx(
            'w-14 h-14 rounded-xl bg-gradient-to-br flex items-center justify-center text-2xl text-white shadow-lg',
            colorMap[color]
          )}
        >
          {icon}
        </div>
      </div>
    </div>
  )
}

