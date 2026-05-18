import { useEffect, useState } from 'react'
import toast from 'react-hot-toast'
import apiClient from '../api/client'
import DataTable from '../components/DataTable'
import Modal from '../components/Modal'
import { useAuthStore } from '../stores/authStore'

interface RequestRecord {
  id: number
  request_no: string
  applicant_id: number
  applicant_name: string
  use_date: string
  use_time_start: string
  use_time_end: string
  destination: string
  purpose: string
  passenger_count: number
  need_driver: number
  status: 'pending' | 'approved' | 'rejected' | 'completed' | 'cancelled'
  approve_remark: string
  created_at: string
}

interface Vehicle {
  id: number
  plate_number: string
}

interface Driver {
  id: number
  name: string
}

const statusMap: Record<string, { label: string; className: string }> = {
  pending: { label: '待审批', className: 'bg-yellow-100 text-yellow-700' },
  approved: { label: '已通过', className: 'bg-green-100 text-green-700' },
  rejected: { label: '已拒绝', className: 'bg-red-100 text-red-700' },
  completed: { label: '已转为调度', className: 'bg-blue-100 text-blue-700' },
  cancelled: { label: '已取消', className: 'bg-gray-100 text-gray-700' },
}

export default function Requests() {
  const { user } = useAuthStore()
  const [records, setRecords] = useState<RequestRecord[]>([])
  const [vehicles, setVehicles] = useState<Vehicle[]>([])
  const [drivers, setDrivers] = useState<Driver[]>([])
  const [loading, setLoading] = useState(true)
  const [modalOpen, setModalOpen] = useState(false)
  const [approveModalOpen, setApproveModalOpen] = useState(false)
  const [convertModalOpen, setConvertModalOpen] = useState(false)
  const [currentRecord, setCurrentRecord] = useState<RequestRecord | null>(null)
  const [approveRemark, setApproveRemark] = useState('')
  const [convertForm, setConvertForm] = useState({ vehicle_id: '', driver_id: '' })
  const [form, setForm] = useState({
    use_date: '',
    use_time_start: '',
    use_time_end: '',
    destination: '',
    purpose: '',
    passenger_count: '1',
    need_driver: '1',
  })

  const isApprover = user?.role === 'dispatcher' || user?.role === 'admin'

  useEffect(() => {
    fetchData()
  }, [])

  const fetchData = async () => {
    try {
      const [reqRes, vehicleRes, driverRes] = await Promise.all([
        apiClient.get('/requests'),
        apiClient.get('/vehicles'),
        apiClient.get('/drivers'),
      ])
      if (reqRes.data.code === 200) setRecords(reqRes.data.data || [])
      if (vehicleRes.data.code === 200) setVehicles(vehicleRes.data.data || [])
      if (driverRes.data.code === 200) setDrivers(driverRes.data.data || [])
    } finally {
      setLoading(false)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      const res = await apiClient.post('/requests', form)
      if (res.data.code === 200) {
        toast.success('申请提交成功')
        setModalOpen(false)
        setForm({ use_date: '', use_time_start: '', use_time_end: '', destination: '', purpose: '', passenger_count: '1', need_driver: '1' })
        fetchData()
      }
    } catch {
      // handled by interceptor
    }
  }

  const handleApprove = async () => {
    if (!currentRecord) return
    try {
      const res = await apiClient.put(`/requests/${currentRecord.id}/approve`, { approve_remark: approveRemark })
      if (res.data.code === 200) {
        toast.success('已审批通过')
        setApproveModalOpen(false)
        setCurrentRecord(null)
        setApproveRemark('')
        fetchData()
      }
    } catch {
      // handled by interceptor
    }
  }

  const handleReject = async () => {
    if (!currentRecord) return
    try {
      const res = await apiClient.put(`/requests/${currentRecord.id}/reject`, { approve_remark: approveRemark })
      if (res.data.code === 200) {
        toast.success('已拒绝')
        setApproveModalOpen(false)
        setCurrentRecord(null)
        setApproveRemark('')
        fetchData()
      }
    } catch {
      // handled by interceptor
    }
  }

  const handleConvert = async () => {
    if (!currentRecord || !convertForm.vehicle_id) return
    try {
      const res = await apiClient.post(`/requests/${currentRecord.id}/convert`, convertForm)
      if (res.data.code === 200) {
        toast.success('已转为调度单')
        setConvertModalOpen(false)
        setCurrentRecord(null)
        setConvertForm({ vehicle_id: '', driver_id: '' })
        fetchData()
      }
    } catch {
      // handled by interceptor
    }
  }

  const openApproveModal = (record: RequestRecord) => {
    setCurrentRecord(record)
    setApproveRemark('')
    setApproveModalOpen(true)
  }

  const openConvertModal = (record: RequestRecord) => {
    setCurrentRecord(record)
    setConvertForm({ vehicle_id: '', driver_id: '' })
    setConvertModalOpen(true)
  }

  const columns = [
    { key: 'request_no', title: '申请单号' },
    { key: 'applicant_name', title: '申请人' },
    { key: 'use_date', title: '用车日期' },
    { key: 'use_time_start', title: '开始时间' },
    { key: 'use_time_end', title: '结束时间' },
    { key: 'destination', title: '目的地' },
    { key: 'purpose', title: '用途' },
    { key: 'passenger_count', title: '乘车人数' },
    {
      key: 'status',
      title: '状态',
      render: (value: string) => {
        const s = statusMap[value]
        return s ? (
          <span className={`inline-flex px-2 py-1 rounded-full text-xs font-medium ${s.className}`}>
            {s.label}
          </span>
        ) : value
      },
    },
    {
      key: 'actions',
      title: '操作',
      render: (_: unknown, record: RequestRecord) => (
        <div className="flex items-center gap-2">
          {record.status === 'pending' && isApprover && (
            <button
              onClick={() => openApproveModal(record)}
              className="px-2 py-1 text-xs bg-green-500 text-white rounded hover:bg-green-600 transition-colors"
            >
              审批
            </button>
          )}
          {record.status === 'approved' && isApprover && (
            <button
              onClick={() => openConvertModal(record)}
              className="px-2 py-1 text-xs bg-primary-600 text-white rounded hover:bg-primary-700 transition-colors"
            >
              转调度
            </button>
          )}
          {(record.status === 'rejected' || record.status === 'completed') && record.approve_remark && (
            <span className="text-xs text-gray-500">备注: {record.approve_remark}</span>
          )}
        </div>
      ),
    },
  ]

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-800">用车申请</h1>
        <button
          onClick={() => setModalOpen(true)}
          className="px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors shadow-sm"
        >
          + 新建申请
        </button>
      </div>

      <DataTable columns={columns} data={records} loading={loading} />

      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title="新建用车申请">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">用车日期</label>
              <input type="date" value={form.use_date} onChange={(e) => setForm({ ...form, use_date: e.target.value })}
                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500 outline-none" required />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">乘车人数</label>
              <input type="number" min="1" value={form.passenger_count} onChange={(e) => setForm({ ...form, passenger_count: e.target.value })}
                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500 outline-none" required />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">开始时间</label>
              <input type="time" value={form.use_time_start} onChange={(e) => setForm({ ...form, use_time_start: e.target.value })}
                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500 outline-none" required />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">结束时间</label>
              <input type="time" value={form.use_time_end} onChange={(e) => setForm({ ...form, use_time_end: e.target.value })}
                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500 outline-none" required />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">是否需要司机</label>
              <select
                value={form.need_driver}
                onChange={(e) => setForm({ ...form, need_driver: e.target.value })}
                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500 outline-none"
              >
                <option value="1">需要</option>
                <option value="0">不需要</option>
              </select>
            </div>
            <div className="col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-1">目的地</label>
              <input type="text" value={form.destination} onChange={(e) => setForm({ ...form, destination: e.target.value })}
                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500 outline-none" required />
            </div>
            <div className="col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-1">用途</label>
              <textarea value={form.purpose} onChange={(e) => setForm({ ...form, purpose: e.target.value })}
                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500 outline-none" rows={3} required />
            </div>
          </div>
          <div className="flex justify-end gap-3 pt-4">
            <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 text-gray-600 hover:bg-gray-100 rounded-lg">取消</button>
            <button type="submit" className="px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700">提交申请</button>
          </div>
        </form>
      </Modal>

      <Modal isOpen={approveModalOpen} onClose={() => setApproveModalOpen(false)} title="审批用车申请" size="lg">
        {currentRecord && (
          <div className="space-y-4">
            <div className="bg-gray-50 rounded-lg p-4 space-y-2">
              <div className="flex justify-between"><span className="text-gray-500">申请单号</span><span className="font-medium">{currentRecord.request_no}</span></div>
              <div className="flex justify-between"><span className="text-gray-500">申请人</span><span className="font-medium">{currentRecord.applicant_name}</span></div>
              <div className="flex justify-between"><span className="text-gray-500">用车日期</span><span className="font-medium">{currentRecord.use_date}</span></div>
              <div className="flex justify-between"><span className="text-gray-500">时间</span><span className="font-medium">{currentRecord.use_time_start} - {currentRecord.use_time_end}</span></div>
              <div className="flex justify-between"><span className="text-gray-500">目的地</span><span className="font-medium">{currentRecord.destination}</span></div>
              <div className="flex justify-between"><span className="text-gray-500">乘车人数</span><span className="font-medium">{currentRecord.passenger_count}人</span></div>
              <div className="flex justify-between"><span className="text-gray-500">用途</span><span className="font-medium max-w-xs text-right">{currentRecord.purpose}</span></div>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">审批备注</label>
              <textarea
                value={approveRemark}
                onChange={(e) => setApproveRemark(e.target.value)}
                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500 outline-none"
                rows={2}
                placeholder="可选"
              />
            </div>
            <div className="flex justify-end gap-3 pt-2">
              <button onClick={() => setApproveModalOpen(false)} className="px-4 py-2 text-gray-600 hover:bg-gray-100 rounded-lg">取消</button>
              <button onClick={handleReject} className="px-4 py-2 bg-red-500 text-white rounded-lg hover:bg-red-600">拒绝</button>
              <button onClick={handleApprove} className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700">批准</button>
            </div>
          </div>
        )}
      </Modal>

      <Modal isOpen={convertModalOpen} onClose={() => setConvertModalOpen(false)} title="转为调度单">
        {currentRecord && (
          <div className="space-y-4">
            <div className="bg-gray-50 rounded-lg p-4 space-y-2">
              <div className="flex justify-between"><span className="text-gray-500">申请单号</span><span className="font-medium">{currentRecord.request_no}</span></div>
              <div className="flex justify-between"><span className="text-gray-500">用车日期</span><span className="font-medium">{currentRecord.use_date}</span></div>
              <div className="flex justify-between"><span className="text-gray-500">时间</span><span className="font-medium">{currentRecord.use_time_start} - {currentRecord.use_time_end}</span></div>
              <div className="flex justify-between"><span className="text-gray-500">目的地</span><span className="font-medium">{currentRecord.destination}</span></div>
              <div className="flex justify-between"><span className="text-gray-500">用途</span><span className="font-medium max-w-xs text-right">{currentRecord.purpose}</span></div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">选择车辆</label>
                <select
                  value={convertForm.vehicle_id}
                  onChange={(e) => setConvertForm({ ...convertForm, vehicle_id: e.target.value })}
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
                  value={convertForm.driver_id}
                  onChange={(e) => setConvertForm({ ...convertForm, driver_id: e.target.value })}
                  className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500 outline-none"
                >
                  <option value="">请选择</option>
                  {drivers.map((d) => (
                    <option key={d.id} value={d.id}>{d.name}</option>
                  ))}
                </select>
              </div>
            </div>
            <div className="flex justify-end gap-3 pt-4">
              <button onClick={() => setConvertModalOpen(false)} className="px-4 py-2 text-gray-600 hover:bg-gray-100 rounded-lg">取消</button>
              <button onClick={handleConvert} className="px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700">确认转换</button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  )
}
