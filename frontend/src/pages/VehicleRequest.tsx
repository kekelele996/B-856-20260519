import { useEffect, useState } from 'react'
import toast from 'react-hot-toast'
import apiClient from '../api/client'
import DataTable from '../components/DataTable'
import Modal from '../components/Modal'
import { useAuthStore } from '../stores/authStore'

interface VehicleRequestRecord {
  id: number
  request_no: string
  applicant_name: string
  department_name: string
  use_date: string
  use_time_start: string
  use_time_end: string
  destination: string
  purpose: string
  passenger_count: number
  need_driver: number
  status: string
  approver_id: number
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

const statusMap: Record<string, { label: string; color: string }> = {
  pending: { label: '待审批', color: 'bg-yellow-100 text-yellow-800' },
  approved: { label: '已通过', color: 'bg-green-100 text-green-800' },
  rejected: { label: '已拒绝', color: 'bg-red-100 text-red-800' },
  completed: { label: '已完成', color: 'bg-blue-100 text-blue-800' },
  cancelled: { label: '已取消', color: 'bg-gray-100 text-gray-800' },
}

export default function VehicleRequest() {
  const { user } = useAuthStore()
  const [records, setRecords] = useState<VehicleRequestRecord[]>([])
  const [vehicles, setVehicles] = useState<Vehicle[]>([])
  const [drivers, setDrivers] = useState<Driver[]>([])
  const [loading, setLoading] = useState(true)
  const [applyModalOpen, setApplyModalOpen] = useState(false)
  const [dispatchModalOpen, setDispatchModalOpen] = useState(false)
  const [approveModalOpen, setApproveModalOpen] = useState(false)
  const [selectedRequest, setSelectedRequest] = useState<VehicleRequestRecord | null>(null)
  const [approveAction, setApproveAction] = useState<'approve' | 'reject'>('approve')
  const [approveRemark, setApproveRemark] = useState('')

  const [applyForm, setApplyForm] = useState({
    use_date: '',
    use_time_start: '',
    use_time_end: '',
    destination: '',
    purpose: '',
    passenger_count: '1',
    need_driver: '1',
  })

  const [dispatchForm, setDispatchForm] = useState({
    vehicle_id: '',
    driver_id: '',
  })

  useEffect(() => {
    fetchData()
  }, [])

  const fetchData = async () => {
    try {
      const [requestRes, vehicleRes, driverRes] = await Promise.all([
        apiClient.get('/vehicle-requests'),
        apiClient.get('/vehicles'),
        apiClient.get('/drivers'),
      ])
      if (requestRes.data.code === 200) setRecords(requestRes.data.data || [])
      if (vehicleRes.data.code === 200) setVehicles(vehicleRes.data.data || [])
      if (driverRes.data.code === 200) setDrivers(driverRes.data.data || [])
    } finally {
      setLoading(false)
    }
  }

  const handleApply = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      const res = await apiClient.post('/vehicle-requests', {
        ...applyForm,
        passenger_count: parseInt(applyForm.passenger_count) || 1,
        need_driver: parseInt(applyForm.need_driver) || 1,
      })
      if (res.data.code === 200) {
        toast.success('申请提交成功')
        setApplyModalOpen(false)
        setApplyForm({
          use_date: '',
          use_time_start: '',
          use_time_end: '',
          destination: '',
          purpose: '',
          passenger_count: '1',
          need_driver: '1',
        })
        fetchData()
      }
    } catch {
      // handled by interceptor
    }
  }

  const handleApprove = async () => {
    if (!selectedRequest) return
    try {
      const endpoint = approveAction === 'approve'
        ? `/vehicle-requests/${selectedRequest.id}/approve`
        : `/vehicle-requests/${selectedRequest.id}/reject`
      const res = await apiClient.put(endpoint, { approve_remark: approveRemark })
      if (res.data.code === 200) {
        toast.success(approveAction === 'approve' ? '审批通过' : '已拒绝')
        setApproveModalOpen(false)
        setApproveRemark('')
        setSelectedRequest(null)
        fetchData()
      }
    } catch {
      // handled by interceptor
    }
  }

  const handleToDispatch = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedRequest) return
    try {
      const res = await apiClient.post(`/vehicle-requests/${selectedRequest.id}/to-dispatch`, dispatchForm)
      if (res.data.code === 200) {
        toast.success('转调度单成功')
        setDispatchModalOpen(false)
        setDispatchForm({ vehicle_id: '', driver_id: '' })
        setSelectedRequest(null)
        fetchData()
      }
    } catch {
      // handled by interceptor
    }
  }

  const openApproveModal = (record: VehicleRequestRecord, action: 'approve' | 'reject') => {
    setSelectedRequest(record)
    setApproveAction(action)
    setApproveRemark('')
    setApproveModalOpen(true)
  }

  const openDispatchModal = (record: VehicleRequestRecord) => {
    setSelectedRequest(record)
    setDispatchForm({ vehicle_id: '', driver_id: '' })
    setDispatchModalOpen(true)
  }

  const isDispatcher = user?.role === 'admin' || user?.role === 'dispatcher'

  const columns = [
    { key: 'request_no', title: '申请单号' },
    { key: 'applicant_name', title: '申请人' },
    { key: 'department_name', title: '部门' },
    { key: 'use_date', title: '用车日期' },
    {
      key: 'use_time_start',
      title: '时间段',
      render: (_: unknown, record: VehicleRequestRecord) => {
        const r = record as Record<string, unknown>
        return `${r.use_time_start || '-'} ~ ${r.use_time_end || '-'}`
      },
    },
    { key: 'destination', title: '目的地' },
    { key: 'purpose', title: '用途' },
    { key: 'passenger_count', title: '乘车人数' },
    {
      key: 'status',
      title: '状态',
      render: (value: unknown) => {
        const s = statusMap[String(value)] || { label: String(value), color: 'bg-gray-100 text-gray-800' }
        return (
          <span className={`px-2 py-1 rounded-full text-xs font-medium ${s.color}`}>
            {s.label}
          </span>
        )
      },
    },
    {
      key: 'actions',
      title: '操作',
      render: (_: unknown, record: VehicleRequestRecord) => {
        const rec = record as Record<string, unknown>
        const status = String(rec.status)
        return (
          <div className="flex items-center gap-2">
            {status === 'pending' && isDispatcher && (
              <>
                <button
                  onClick={() => openApproveModal(record, 'approve')}
                  className="text-green-600 hover:text-green-800 text-sm font-medium"
                >
                  批准
                </button>
                <button
                  onClick={() => openApproveModal(record, 'reject')}
                  className="text-red-600 hover:text-red-800 text-sm font-medium"
                >
                  拒绝
                </button>
              </>
            )}
            {status === 'approved' && isDispatcher && (
              <button
                onClick={() => openDispatchModal(record)}
                className="text-primary-600 hover:text-primary-800 text-sm font-medium"
              >
                转调度单
              </button>
            )}
          </div>
        )
      },
    },
  ]

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-800">用车申请</h1>
        <button
          onClick={() => setApplyModalOpen(true)}
          className="px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors shadow-sm"
        >
          + 提交申请
        </button>
      </div>

      <DataTable columns={columns} data={records} loading={loading} />

      <Modal isOpen={applyModalOpen} onClose={() => setApplyModalOpen(false)} title="提交用车申请" size="lg">
        <form onSubmit={handleApply} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">用车日期</label>
              <input type="date" value={applyForm.use_date}
                onChange={(e) => setApplyForm({ ...applyForm, use_date: e.target.value })}
                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500 outline-none" required />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">开始时间</label>
              <input type="time" value={applyForm.use_time_start}
                onChange={(e) => setApplyForm({ ...applyForm, use_time_start: e.target.value })}
                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500 outline-none" required />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">结束时间</label>
              <input type="time" value={applyForm.use_time_end}
                onChange={(e) => setApplyForm({ ...applyForm, use_time_end: e.target.value })}
                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500 outline-none" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">乘车人数</label>
              <input type="number" min="1" value={applyForm.passenger_count}
                onChange={(e) => setApplyForm({ ...applyForm, passenger_count: e.target.value })}
                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500 outline-none" required />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">是否需要司机</label>
              <select value={applyForm.need_driver}
                onChange={(e) => setApplyForm({ ...applyForm, need_driver: e.target.value })}
                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500 outline-none">
                <option value="1">需要</option>
                <option value="0">不需要</option>
              </select>
            </div>
            <div className="col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-1">目的地</label>
              <input type="text" value={applyForm.destination}
                onChange={(e) => setApplyForm({ ...applyForm, destination: e.target.value })}
                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500 outline-none" required />
            </div>
            <div className="col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-1">用途</label>
              <textarea value={applyForm.purpose}
                onChange={(e) => setApplyForm({ ...applyForm, purpose: e.target.value })}
                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500 outline-none" rows={2} required />
            </div>
          </div>
          <div className="flex justify-end gap-3 pt-4">
            <button type="button" onClick={() => setApplyModalOpen(false)}
              className="px-4 py-2 text-gray-600 hover:bg-gray-100 rounded-lg">取消</button>
            <button type="submit"
              className="px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700">提交</button>
          </div>
        </form>
      </Modal>

      <Modal isOpen={approveModalOpen} onClose={() => setApproveModalOpen(false)} title={approveAction === 'approve' ? '审批通过' : '拒绝申请'}>
        <div className="space-y-4">
          {selectedRequest && (
            <div className="bg-gray-50 rounded-lg p-3 text-sm">
              <p><span className="text-gray-500">申请单号：</span>{selectedRequest.request_no}</p>
              <p><span className="text-gray-500">目的地：</span>{selectedRequest.destination}</p>
              <p><span className="text-gray-500">用途：</span>{selectedRequest.purpose}</p>
            </div>
          )}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">审批备注</label>
            <textarea value={approveRemark}
              onChange={(e) => setApproveRemark(e.target.value)}
              className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500 outline-none" rows={2}
              placeholder="请输入审批意见（可选）" />
          </div>
          <div className="flex justify-end gap-3 pt-4">
            <button type="button" onClick={() => setApproveModalOpen(false)}
              className="px-4 py-2 text-gray-600 hover:bg-gray-100 rounded-lg">取消</button>
            <button type="button" onClick={handleApprove}
              className={`px-4 py-2 text-white rounded-lg ${approveAction === 'approve' ? 'bg-green-600 hover:bg-green-700' : 'bg-red-600 hover:bg-red-700'}`}>
              {approveAction === 'approve' ? '确认批准' : '确认拒绝'}
            </button>
          </div>
        </div>
      </Modal>

      <Modal isOpen={dispatchModalOpen} onClose={() => setDispatchModalOpen(false)} title="转为调度单" size="lg">
        <form onSubmit={handleToDispatch} className="space-y-4">
          {selectedRequest && (
            <div className="bg-gray-50 rounded-lg p-3 text-sm space-y-1">
              <p><span className="text-gray-500">申请单号：</span>{selectedRequest.request_no}</p>
              <p><span className="text-gray-500">用车日期：</span>{selectedRequest.use_date}</p>
              <p><span className="text-gray-500">时间段：</span>{selectedRequest.use_time_start} ~ {selectedRequest.use_time_end}</p>
              <p><span className="text-gray-500">目的地：</span>{selectedRequest.destination}</p>
              <p><span className="text-gray-500">用途：</span>{selectedRequest.purpose}</p>
              <p><span className="text-gray-500">乘车人数：</span>{selectedRequest.passenger_count}</p>
            </div>
          )}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">选择车辆</label>
              <select value={dispatchForm.vehicle_id}
                onChange={(e) => setDispatchForm({ ...dispatchForm, vehicle_id: e.target.value })}
                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500 outline-none" required>
                <option value="">请选择</option>
                {vehicles.filter(v => (v as Record<string, unknown>).status === 'available').map((v) => (
                  <option key={v.id} value={v.id}>{v.plate_number}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">选择司机</label>
              <select value={dispatchForm.driver_id}
                onChange={(e) => setDispatchForm({ ...dispatchForm, driver_id: e.target.value })}
                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500 outline-none">
                <option value="">请选择</option>
                {drivers.map((d) => (
                  <option key={d.id} value={d.id}>{d.name}</option>
                ))}
              </select>
            </div>
          </div>
          <p className="text-xs text-gray-400">目的地和用途将从申请单自动带入</p>
          <div className="flex justify-end gap-3 pt-4">
            <button type="button" onClick={() => setDispatchModalOpen(false)}
              className="px-4 py-2 text-gray-600 hover:bg-gray-100 rounded-lg">取消</button>
            <button type="submit"
              className="px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700">确认转调度</button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
