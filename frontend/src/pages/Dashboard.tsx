import { useEffect, useState } from 'react'
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from 'recharts'
import apiClient from '../api/client'
import StatCard from '../components/StatCard'
import { PageSkeleton } from '../components/LoadingSkeleton'

interface DashboardStats {
  total_vehicles: number
  available_vehicles: number
  in_use_vehicles: number
  maintenance_vehicles: number
  scrapped_vehicles: number
  today_dispatch: number
  pending_requests: number
  monthly_expense: number
  monthly_expenses: { name: string; value: number }[]
}

const COLORS = ['#10b981', '#3b82f6', '#f59e0b', '#ef4444']

export default function Dashboard() {
  const [stats, setStats] = useState<DashboardStats | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchStats()
  }, [])

  const fetchStats = async () => {
    try {
      const res = await apiClient.get('/statistics/dashboard')
      if (res.data.code === 200) {
        setStats(res.data.data)
      }
    } finally {
      setLoading(false)
    }
  }

  if (loading) {
    return <PageSkeleton />
  }

  const expenseData = stats?.monthly_expenses?.length
    ? stats.monthly_expenses
    : []

  const statusData = [
    { name: '可用', value: stats?.available_vehicles || 0 },
    { name: '使用中', value: stats?.in_use_vehicles || 0 },
    { name: '维修中', value: stats?.maintenance_vehicles || 0 },
    { name: '已报废', value: stats?.scrapped_vehicles || 0 },
  ].filter((d) => d.value > 0)

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-gray-800">仪表盘</h1>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="车辆总数"
          value={stats?.total_vehicles || 0}
          icon="🚗"
          color="blue"
        />
        <StatCard
          title="今日调度"
          value={stats?.today_dispatch || 0}
          icon="📅"
          color="green"
        />
        <StatCard
          title="待审批"
          value={stats?.pending_requests || 0}
          icon="⏳"
          color="yellow"
        />
        <StatCard
          title="可用车辆"
          value={stats?.available_vehicles || 0}
          icon="✅"
          color="purple"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white rounded-xl shadow-sm p-6">
          <h3 className="text-lg font-semibold text-gray-800 mb-4">月度费用统计</h3>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={expenseData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
              <XAxis dataKey="name" />
              <YAxis />
              <Tooltip />
              <Bar dataKey="value" fill="#6366f1" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="bg-white rounded-xl shadow-sm p-6">
          <h3 className="text-lg font-semibold text-gray-800 mb-4">车辆状态分布</h3>
          <ResponsiveContainer width="100%" height={300}>
            <PieChart>
              <Pie
                data={statusData}
                cx="50%"
                cy="50%"
                innerRadius={60}
                outerRadius={100}
                dataKey="value"
                label={({ name, percent }) =>
                  `${name} ${(percent * 100).toFixed(0)}%`
                }
              >
                {statusData.map((_, index) => (
                  <Cell key={index} fill={COLORS[index % COLORS.length]} />
                ))}
              </Pie>
              <Tooltip />
            </PieChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  )
}

