import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import toast from 'react-hot-toast'
import apiClient from '../api/client'
import DataTable from '../components/DataTable'
import Modal from '../components/Modal'

interface DispatchRecord {
  id: number
  dispatch_no: string
  plate_number: string
  driver_name: string
  use_date: string
  use_time_start: string
  destination: string
  purpose: string
}

interface Vehicle {
  id: number
  plate_number: string
}

interface Driver {
  id: number
  name: string
}

export default function Dispatch() {
  const [records, setRecords] = useState<DispatchRecord[]>([])
  const [vehicles, setVehicles] = useState<Vehicle[]>([])
  const [drivers, setDrivers] = useState<Driver[]>([])
  const [loading, setLoading] = useState(true)
  const [modalOpen, setModalOpen] = useState(false)
  const [searchParams] = useSearchParams()
  const [form, setForm] = useState({
    vehicle_id: '',
    driver_id: '',
    use_date: '',
    use_time_start: '',
    destination: '',
    purpose: '',
  })

  useEffect(() => {
    fetchData()
  }, [])

  useEffect(() => {
    const destination = searchParams.get('destination')
    const purpose = searchParams.get('purpose')
    const use_date = searchParams.get('use_date')
    const use_time_start = searchParams.get('use_time_start')
    if (destination || purpose || use_date || use_time_start) {
      setForm((prev) => ({
        ...prev,
        destination: destination || prev.destination,
        purpose: purpose || prev.purpose,
        use_date: use_date || prev.use_date,
        use_time_start: use_time_start || prev.use_time_start,
      }))
      setModalOpen(true)
    }
  }, [searchParams])

  const fetchData = async () => {
    try {
      const [dispatchRes, vehicleRes, driverRes] = await Promise.all([
        apiClient.get('/dispatch'),
        apiClient.get('/vehicles'),
        apiClient.get('/drivers'),
      ])
      if (dispatchRes.data.code === 200) setRecords(dispatchRes.data.data || [])
      if (vehicleRes.data.code === 200) setVehicles(vehicleRes.data.data || [])
      if (driverRes.data.code === 200) setDrivers(driverRes.data.data || [])
    } finally {
      setLoading(false)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      const res = await apiClient.post('/dispatch', form)
      if (res.data.code === 200) {
        toast.success('创建成功')
        setModalOpen(false)
        setForm({ vehicle_id: '', driver_id: '', use_date: '', use_time_start: '', destination: '', purpose: '' })
        fetchData()
      }
    } catch {
      // handled by interceptor
    }
  }

  const columns = [
    { key: 'dispatch_no', title: '调度单号' },
    { key: 'plate_number', title: '车牌号' },
    { key: 'driver_name', title: '司机' },
    { key: 'use_date', title: '用车日期' },
    { key: 'use_time_start', title: '开始时间' },
    { key: 'destination', title: '目的地' },
    { key: 'purpose', title: '用途' },
  ]

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-800">调度管理</h1>
        <button
          onClick={() => setModalOpen(true)}
          className="px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors shadow-sm"
        >
          + 新建调度
        </button>
      </div>

      <DataTable columns={columns} data={records} loading={loading} />

      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title="新建调度单">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">选择车辆</label>
              <select
                value={form.vehicle_id}
                onChange={(e) => setForm({ ...form, vehicle_id: e.target.value })}
                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500 outline-none"
                required
              >
                <option value="">请选择</option>
                {vehicles.map((v) => (
                  <option key={v.id} value={v.id}>{v.plate_number}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">选择司机</label>
              <select
                value={form.driver_id}
                onChange={(e) => setForm({ ...form, driver_id: e.target.value })}
                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500 outline-none"
                required
              >
                <option value="">请选择</option>
                {drivers.map((d) => (
                  <option key={d.id} value={d.id}>{d.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">用车日期</label>
              <input type="date" value={form.use_date} onChange={(e) => setForm({ ...form, use_date: e.target.value })}
                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500 outline-none" required />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">开始时间</label>
              <input type="time" value={form.use_time_start} onChange={(e) => setForm({ ...form, use_time_start: e.target.value })}
                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500 outline-none" />
            </div>
            <div className="col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-1">目的地</label>
              <input type="text" value={form.destination} onChange={(e) => setForm({ ...form, destination: e.target.value })}
                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500 outline-none" required />
            </div>
            <div className="col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-1">用途</label>
              <textarea value={form.purpose} onChange={(e) => setForm({ ...form, purpose: e.target.value })}
                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500 outline-none" rows={2} />
            </div>
          </div>
          <div className="flex justify-end gap-3 pt-4">
            <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 text-gray-600 hover:bg-gray-100 rounded-lg">取消</button>
            <button type="submit" className="px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700">确定</button>
          </div>
        </form>
      </Modal>
    </div>
  )
}

