import { useEffect, useState } from 'react'
import toast from 'react-hot-toast'
import apiClient from '../api/client'
import DataTable from '../components/DataTable'
import Modal from '../components/Modal'

interface Vehicle {
  id: number
  plate_number: string
  brand: string
  model: string
  color: string
  status: string
  fuel_type: string
  driver_name?: string
}

const statusMap: Record<string, { label: string; color: string }> = {
  available: { label: '可用', color: 'bg-green-100 text-green-700' },
  in_use: { label: '使用中', color: 'bg-blue-100 text-blue-700' },
  maintenance: { label: '维修中', color: 'bg-yellow-100 text-yellow-700' },
}

export default function Vehicles() {
  const [vehicles, setVehicles] = useState<Vehicle[]>([])
  const [loading, setLoading] = useState(true)
  const [modalOpen, setModalOpen] = useState(false)
  const [form, setForm] = useState({
    plate_number: '',
    brand: '',
    model: '',
    color: '',
    fuel_type: '汽油',
    status: 'available',
  })

  useEffect(() => {
    fetchVehicles()
  }, [])

  const fetchVehicles = async () => {
    try {
      const res = await apiClient.get('/vehicles')
      if (res.data.code === 200) {
        setVehicles(res.data.data || [])
      }
    } finally {
      setLoading(false)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      const res = await apiClient.post('/vehicles', form)
      if (res.data.code === 200) {
        toast.success('添加成功')
        setModalOpen(false)
        setForm({ plate_number: '', brand: '', model: '', color: '', fuel_type: '汽油', status: 'available' })
        fetchVehicles()
      }
    } catch {
      // handled by interceptor
    }
  }

  const columns = [
    { key: 'plate_number', title: '车牌号' },
    { key: 'brand', title: '品牌' },
    { key: 'model', title: '型号' },
    { key: 'color', title: '颜色' },
    { key: 'fuel_type', title: '燃料类型' },
    {
      key: 'status',
      title: '状态',
      render: (value: unknown) => {
        const status = statusMap[value as string] || { label: value as string, color: 'bg-gray-100 text-gray-700' }
        return (
          <span className={`px-2 py-1 rounded-full text-xs font-medium ${status.color}`}>
            {status.label}
          </span>
        )
      },
    },
    { key: 'driver_name', title: '绑定司机' },
  ]

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-800">车辆管理</h1>
        <button
          onClick={() => setModalOpen(true)}
          className="px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors shadow-sm"
        >
          + 添加车辆
        </button>
      </div>

      <DataTable columns={columns} data={vehicles} loading={loading} />

      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title="添加车辆">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">车牌号</label>
              <input
                type="text"
                value={form.plate_number}
                onChange={(e) => setForm({ ...form, plate_number: e.target.value })}
                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500 outline-none"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">品牌</label>
              <input
                type="text"
                value={form.brand}
                onChange={(e) => setForm({ ...form, brand: e.target.value })}
                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500 outline-none"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">型号</label>
              <input
                type="text"
                value={form.model}
                onChange={(e) => setForm({ ...form, model: e.target.value })}
                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500 outline-none"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">颜色</label>
              <input
                type="text"
                value={form.color}
                onChange={(e) => setForm({ ...form, color: e.target.value })}
                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500 outline-none"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">燃料类型</label>
              <select
                value={form.fuel_type}
                onChange={(e) => setForm({ ...form, fuel_type: e.target.value })}
                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500 outline-none"
              >
                <option value="汽油">汽油</option>
                <option value="柴油">柴油</option>
                <option value="电动">电动</option>
                <option value="混动">混动</option>
              </select>
            </div>
          </div>
          <div className="flex justify-end gap-3 pt-4">
            <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 text-gray-600 hover:bg-gray-100 rounded-lg">
              取消
            </button>
            <button type="submit" className="px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700">
              确定
            </button>
          </div>
        </form>
      </Modal>
    </div>
  )
}

