import { useEffect, useState } from 'react'
import toast from 'react-hot-toast'
import apiClient from '../api/client'
import DataTable from '../components/DataTable'
import Modal from '../components/Modal'

interface Driver {
  id: number
  name: string
  phone: string
  license_no: string
  license_expire: string
  status: number
  remark?: string
}

export default function Drivers() {
  const [drivers, setDrivers] = useState<Driver[]>([])
  const [loading, setLoading] = useState(true)
  const [modalOpen, setModalOpen] = useState(false)
  const [form, setForm] = useState({
    name: '',
    phone: '',
    license_no: '',
    license_expire: '',
    remark: '',
  })

  useEffect(() => {
    fetchDrivers()
  }, [])

  const fetchDrivers = async () => {
    try {
      const res = await apiClient.get('/drivers')
      if (res.data.code === 200) {
        setDrivers(res.data.data || [])
      }
    } finally {
      setLoading(false)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      const res = await apiClient.post('/drivers', form)
      if (res.data.code === 200) {
        toast.success('添加成功')
        setModalOpen(false)
        setForm({ name: '', phone: '', license_no: '', license_expire: '', remark: '' })
        fetchDrivers()
      }
    } catch {
      // handled by interceptor
    }
  }

  const columns = [
    { key: 'name', title: '姓名' },
    { key: 'phone', title: '联系电话' },
    { key: 'license_no', title: '驾驶证号' },
    { key: 'license_expire', title: '有效期至' },
    {
      key: 'status',
      title: '状态',
      render: (value: unknown) => (
        <span className={`px-2 py-1 rounded-full text-xs font-medium ${value === 1 ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-700'}`}>
          {value === 1 ? '在职' : '离职'}
        </span>
      ),
    },
    { key: 'remark', title: '备注' },
  ]

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-800">司机管理</h1>
        <button
          onClick={() => setModalOpen(true)}
          className="px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors shadow-sm"
        >
          + 添加司机
        </button>
      </div>

      <DataTable columns={columns} data={drivers} loading={loading} />

      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title="添加司机">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">姓名</label>
              <input
                type="text"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500 outline-none"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">联系电话</label>
              <input
                type="tel"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500 outline-none"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">驾驶证号</label>
              <input
                type="text"
                value={form.license_no}
                onChange={(e) => setForm({ ...form, license_no: e.target.value })}
                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500 outline-none"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">有效期至</label>
              <input
                type="date"
                value={form.license_expire}
                onChange={(e) => setForm({ ...form, license_expire: e.target.value })}
                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500 outline-none"
              />
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">备注</label>
            <textarea
              value={form.remark}
              onChange={(e) => setForm({ ...form, remark: e.target.value })}
              className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500 outline-none"
              rows={2}
            />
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

