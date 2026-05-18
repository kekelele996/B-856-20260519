import { useEffect, useState } from 'react'
import toast from 'react-hot-toast'
import apiClient from '../api/client'
import DataTable from '../components/DataTable'
import Modal from '../components/Modal'
import { useAuthStore } from '../stores/authStore'

interface VehicleRequest {
  id: number
  request_no: string
  applicant_id: number
  applicant_name: string
  department_id?: number
  department_name: string
  use_date: string
  use_time_start: string
  use_time_end: string
  destination: string
  purpose: string
  passenger_count: number
  need_driver: number
  assigned_vehicle_id?: number
  assigned_driver_id?: number
  status: 'pending' | 'approved' | 'rejected' | 'completed' | 'cancelled'
  approver_id?: number
  approver_name?: string
  approve_remark?: string
  plate_number?: string
  driver_name?: string
  created_at: string
  updated_at: string
}

interface Vehicle {
  id: number
  plate_number: string
  status: string
}

interface Driver {
  id: number
  name: string
}

interface Department {
  id: number
  name: string
}

const statusMap: Record<string, { label: string; class: string }> = {
  pending: { label: '待审批', class: 'bg-yellow-100 text-yellow-800' },
  approved: { label: '已批准', class: 'bg-green-100 text-green-800' },
  rejected: { label: '已拒绝', class: 'bg-red-100 text-red-800' },
  completed: { label: '已完成', class: 'bg-blue-100 text-blue-800' },
  cancelled: { label: '已取消', class: 'bg-gray-100 text-gray-800' },
}

export default function VehicleRequestPage() {
  const { user } = useAuthStore()
  const [requests, setRequests] = useState<VehicleRequest[]>([])
  const [vehicles, setVehicles] = useState<Vehicle[]>([])
  const [drivers, setDrivers] = useState<Driver[]>([])
  const [departments, setDepartments] = useState<Department[]>([])
  const [loading, setLoading] = useState(true)
  const [createModalOpen, setCreateModalOpen] = useState(false)
  const [approveModalOpen, setApproveModalOpen] = useState(false)
  const [convertModalOpen, setConvertModalOpen] = useState(false)
  const [selectedRequest, setSelectedRequest] = useState<VehicleRequest | null>(null)
  const [form, setForm] = useState({
    use_date: '',
    use_time_start: '',
    use_time_end: '',
    destination: '',
    purpose: '',
    passenger_count: 1,
    department_id: '',
    need_driver: 1,
  })
  const [approveForm, setApproveForm] = useState({
    status: 'approved' as 'approved' | 'rejected',
    approve_remark: '',
  })
  const [convertForm, setConvertForm] = useState({
    vehicle_id: '',
    driver_id: '',
  })

  const isApprover = user?.role === 'admin' || user?.role === 'dispatcher'

  useEffect(() => {
    fetchData()
  }, [])

  const fetchData = async () => {
    try {
      const [reqRes, vehRes, driRes, deptRes] = await Promise.all([
        apiClient.get('/vehicle-requests'),
        apiClient.get('/vehicles'),
        apiClient.get('/drivers'),
        apiClient.get('/departments').catch(() => ({ data: { data: [] } })),
      ])
      if (reqRes.data.code === 200) setRequests(reqRes.data.data || [])
      if (vehRes.data.code === 200) setVehicles(vehRes.data.data || [])
      if (driRes.data.code === 200) setDrivers(driRes.data.data || [])
      if (deptRes.data?.code === 200) setDepartments(deptRes.data.data || [])
    } finally {
      setLoading(false)
    }
  }

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      const res = await apiClient.post('/vehicle-requests', form)
      if (res.data.code === 200) {
        toast.success('申请提交成功')
        setCreateModalOpen(false)
        resetForm()
        fetchData()
      }
    } catch {
      // handled by interceptor
    }
  }

  const handleApproveSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedRequest) return
    try {
      const res = await apiClient.put(`/vehicle-requests/${selectedRequest.id}/approve`, approveForm)
      if (res.data.code === 200) {
        toast.success(approveForm.status === 'approved' ? '已批准' : '已拒绝')
        setApproveModalOpen(false)
        setSelectedRequest(null)
        fetchData()
      }
    } catch {
      // handled by interceptor
    }
  }

  const handleConvertSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedRequest) return
    try {
      const res = await apiClient.post(`/vehicle-requests/${selectedRequest.id}/convert-to-dispatch`, convertForm)
      if (res.data.code === 200) {
        toast.success('已转为调度单')
        setConvertModalOpen(false)
        setSelectedRequest(null)
        fetchData()
      }
    } catch {
      // handled by interceptor
    }
  }

  const openApproveModal = (request: VehicleRequest) => {
    setSelectedRequest(request)
    setApproveForm({ status: 'approved', approve_remark: '' })
    setApproveModalOpen(true)
  }

  const openConvertModal = (request: VehicleRequest) => {
    setSelectedRequest(request)
    setConvertForm({
      vehicle_id: request.assigned_vehicle_id?.toString() || '',
      driver_id: request.assigned_driver_id?.toString() || '',
    })
    setConvertModalOpen(true)
  }

  const resetForm = () => {
    setForm({
      use_date: '',
      use_time_start: '',
      use_time_end: '',
      destination: '',
      purpose: '',
      passenger_count: 1,
      department_id: '',
      need_driver: 1,
    })
  }

  const columns = [
    { key: 'request_no', title: '申请单号' },
    { key: 'applicant_name', title: '申请人' },
    { key: 'department_name', title: '部门' },
    { key: 'use_date', title: '用车日期' },
    { key: 'use_time_start', title: '开始时间' },
    { key: 'use_time_end', title: '结束时间' },
    { key: 'destination', title: '目的地' },
    { key: 'passenger_count', title: '乘车人数' },
    {
      key: 'status',
      title: '状态',
      render: (value: unknown) => {
        const val = value as string
        const info = statusMap[val] || { label: val, class: 'bg-gray-100 text-gray-800' }
        return <span className={`px-2 py-1 rounded-full text-xs font-medium ${info.class}`}>{info.label}</span>
      },
    },
    {
      key: 'actions',
      title: '操作',
      render: (_: unknown, record: VehicleRequest) => (
        <div className="flex gap-2">
          {isApprover && record.status === 'pending' && (
            <button
              onClick={() => openApproveModal(record)}
              className="text-primary-600 hover:text-primary-800 text-sm font-medium"
            >
              审批
            </button>
          )}
          {isApprover && record.status === 'approved' && (
            <button
              onClick={() => openConvertModal(record)}
              className="text-green-600 hover:text-green-800 text-sm font-medium"
            >
              转调度
            </button>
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
          onClick={() => setCreateModalOpen(true)}
          className="px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors shadow-sm"
        >
          + 提交申请
        </button>
      </div>

      <DataTable columns={columns} data={requests} loading={loading} />

      {/* 新建申请 Modal */}
      <Modal isOpen={createModalOpen} onClose={() => setCreateModalOpen(false)} title="提交用车申请">
        <form onSubmit={handleCreateSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">用车日期</label>
              <input
                type="date"
                value={form.use_date}
                onChange={(e) => setForm({ ...form, use_date: e.target.value })}
                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500 outline-none"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">部门</label>
              <select
                value={form.department_id}
                onChange={(e) => setForm({ ...form, department_id: e.target.value })}
                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500 outline-none"
              >
                <option value="">请选择</option>
                {departments.map((d) => (
                  <option key={d.id} value={d.id}>{d.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">开始时间</label>
              <input
                type="time"
                value={form.use_time_start}
                onChange={(e) => setForm({ ...form, use_time_start: e.target.value })}
                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500 outline-none"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">结束时间</label>
              <input
                type="time"
                value={form.use_time_end}
                onChange={(e) => setForm({ ...form, use_time_end: e.target.value })}
                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500 outline-none"
                required
              />
            </div>
            <div className="col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-1">目的地</label>
              <input
                type="text"
                value={form.destination}
                onChange={(e) => setForm({ ...form, destination: e.target.value })}
                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500 outline-none"
                placeholder="请输入目的地"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">乘车人数</label>
              <input
                type="number"
                min="1"
                value={form.passenger_count}
                onChange={(e) => setForm({ ...form, passenger_count: parseInt(e.target.value) || 1 })}
                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500 outline-none"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">是否需要司机</label>
              <select
                value={form.need_driver}
                onChange={(e) => setForm({ ...form, need_driver: parseInt(e.target.value) })}
                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500 outline-none"
              >
                <option value={1}>需要</option>
                <option value={0}>不需要</option>
              </select>
            </div>
            <div className="col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-1">用途</label>
              <textarea
                value={form.purpose}
                onChange={(e) => setForm({ ...form, purpose: e.target.value })}
                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500 outline-none"
                rows={3}
                placeholder="请详细说明用车用途"
                required
              />
            </div>
          </div>
          <div className="flex justify-end gap-3 pt-4">
            <button
              type="button"
              onClick={() => setCreateModalOpen(false)}
              className="px-4 py-2 text-gray-600 hover:bg-gray-100 rounded-lg"
            >
              取消
            </button>
            <button
              type="submit"
              className="px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700"
            >
              提交申请
            </button>
          </div>
        </form>
      </Modal>

      {/* 审批 Modal */}
      <Modal isOpen={approveModalOpen} onClose={() => setApproveModalOpen(false)} title="审批用车申请">
        {selectedRequest && (
          <div className="space-y-4">
            <div className="bg-gray-50 rounded-lg p-4 space-y-2 text-sm">
              <div className="grid grid-cols-2 gap-2">
                <div><span className="text-gray-500">申请单号：</span>{selectedRequest.request_no}</div>
                <div><span className="text-gray-500">申请人：</span>{selectedRequest.applicant_name}</div>
                <div><span className="text-gray-500">用车日期：</span>{selectedRequest.use_date}</div>
                <div><span className="text-gray-500">时间：</span>{selectedRequest.use_time_start} - {selectedRequest.use_time_end}</div>
              </div>
              <div><span className="text-gray-500">目的地：</span>{selectedRequest.destination}</div>
              <div><span className="text-gray-500">用途：</span>{selectedRequest.purpose}</div>
            </div>
            <form onSubmit={handleApproveSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">审批结果</label>
                <div className="flex gap-4">
                  <label className="flex items-center gap-2">
                    <input
                      type="radio"
                      name="status"
                      value="approved"
                      checked={approveForm.status === 'approved'}
                      onChange={(e) => setApproveForm({ ...approveForm, status: e.target.value as 'approved' | 'rejected' })}
                      className="text-primary-600 focus:ring-primary-500"
                    />
                    <span>批准</span>
                  </label>
                  <label className="flex items-center gap-2">
                    <input
                      type="radio"
                      name="status"
                      value="rejected"
                      checked={approveForm.status === 'rejected'}
                      onChange={(e) => setApproveForm({ ...approveForm, status: e.target.value as 'approved' | 'rejected' })}
                      className="text-primary-600 focus:ring-primary-500"
                    />
                    <span>拒绝</span>
                  </label>
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">审批意见</label>
                <textarea
                  value={approveForm.approve_remark}
                  onChange={(e) => setApproveForm({ ...approveForm, approve_remark: e.target.value })}
                  className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500 outline-none"
                  rows={2}
                  placeholder="请输入审批意见（可选）"
                />
              </div>
              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setApproveModalOpen(false)}
                  className="px-4 py-2 text-gray-600 hover:bg-gray-100 rounded-lg"
                >
                  取消
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700"
                >
                  确认
                </button>
              </div>
            </form>
          </div>
        )}
      </Modal>

      {/* 转调度 Modal */}
      <Modal isOpen={convertModalOpen} onClose={() => setConvertModalOpen(false)} title="转为调度单">
        {selectedRequest && (
          <div className="space-y-4">
            <div className="bg-gray-50 rounded-lg p-4 space-y-2 text-sm">
              <div className="grid grid-cols-2 gap-2">
                <div><span className="text-gray-500">申请单号：</span>{selectedRequest.request_no}</div>
                <div><span className="text-gray-500">申请人：</span>{selectedRequest.applicant_name}</div>
                <div><span className="text-gray-500">用车日期：</span>{selectedRequest.use_date}</div>
                <div><span className="text-gray-500">时间：</span>{selectedRequest.use_time_start} - {selectedRequest.use_time_end}</div>
              </div>
              <div><span className="text-gray-500">目的地：</span>{selectedRequest.destination}</div>
              <div><span className="text-gray-500">用途：</span>{selectedRequest.purpose}</div>
            </div>
            <form onSubmit={handleConvertSubmit} className="space-y-4">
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
                    {vehicles.filter(v => v.status === 'available').map((v) => (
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
              <p className="text-sm text-gray-500">
                将自动带入目的地、用途、用车日期时间等信息创建调度单
              </p>
              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setConvertModalOpen(false)}
                  className="px-4 py-2 text-gray-600 hover:bg-gray-100 rounded-lg"
                >
                  取消
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700"
                >
                  确认转换
                </button>
              </div>
            </form>
          </div>
        )}
      </Modal>
    </div>
  )
}
