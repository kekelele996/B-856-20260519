import { useEffect, useState } from 'react'
import toast from 'react-hot-toast'
import apiClient from '../api/client'
import DataTable from '../components/DataTable'
import Modal from '../components/Modal'

interface FuelingRecord {
  id: number
  fueling_no: string
  plate_number: string
  fueling_date: string
  fuel_station: string
  fuel_type: string
  quantity: number
  unit_price: number
  total_amount: number
  mileage: number
}

interface Vehicle {
  id: number
  plate_number: string
}

export default function Fueling() {
  const [records, setRecords] = useState<FuelingRecord[]>([])
  const [vehicles, setVehicles] = useState<Vehicle[]>([])
  const [loading, setLoading] = useState(true)
  const [modalOpen, setModalOpen] = useState(false)
  const [form, setForm] = useState({
    vehicle_id: '', fueling_date: '', fuel_station: '', fuel_type: '92号汽油',
    quantity: '', unit_price: '', mileage: '', remark: '',
  })

  useEffect(() => {
    fetchData()
  }, [])

  const fetchData = async () => {
    try {
      const [fuelingRes, vehicleRes] = await Promise.all([
        apiClient.get('/fueling'),
        apiClient.get('/vehicles'),
      ])
      if (fuelingRes.data.code === 200) setRecords(fuelingRes.data.data || [])
      if (vehicleRes.data.code === 200) setVehicles(vehicleRes.data.data || [])
    } finally {
      setLoading(false)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    const quantity = parseFloat(form.quantity)
    const unit_price = parseFloat(form.unit_price)
    try {
      const res = await apiClient.post('/fueling', {
        ...form, quantity, unit_price, total_amount: quantity * unit_price, mileage: parseInt(form.mileage) || 0,
      })
      if (res.data.code === 200) {
        toast.success('添加成功')
        setModalOpen(false)
        setForm({ vehicle_id: '', fueling_date: '', fuel_station: '', fuel_type: '92号汽油', quantity: '', unit_price: '', mileage: '', remark: '' })
        fetchData()
      }
    } catch { /* handled */ }
  }

  const columns = [
    { key: 'fueling_no', title: '加油单号' },
    { key: 'plate_number', title: '车牌号' },
    { key: 'fueling_date', title: '加油日期' },
    { key: 'fuel_station', title: '加油站' },
    { key: 'fuel_type', title: '油品' },
    { key: 'quantity', title: '加油量(L)', render: (v: unknown) => `${v} L` },
    { key: 'total_amount', title: '金额', render: (v: unknown) => <span className="text-red-600 font-medium">¥{Number(v).toFixed(2)}</span> },
    { key: 'mileage', title: '当前里程' },
  ]

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-800">加油记录</h1>
        <button onClick={() => setModalOpen(true)} className="px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors shadow-sm">
          + 添加加油
        </button>
      </div>
      <DataTable columns={columns} data={records} loading={loading} />
      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title="添加加油记录">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">选择车辆</label>
              <select value={form.vehicle_id} onChange={(e) => setForm({ ...form, vehicle_id: e.target.value })}
                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500 outline-none" required>
                <option value="">请选择</option>
                {vehicles.map((v) => <option key={v.id} value={v.id}>{v.plate_number}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">加油日期</label>
              <input type="date" value={form.fueling_date} onChange={(e) => setForm({ ...form, fueling_date: e.target.value })}
                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500 outline-none" required />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">加油站</label>
              <input type="text" value={form.fuel_station} onChange={(e) => setForm({ ...form, fuel_station: e.target.value })}
                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500 outline-none" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">油品</label>
              <select value={form.fuel_type} onChange={(e) => setForm({ ...form, fuel_type: e.target.value })}
                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500 outline-none">
                <option>92号汽油</option><option>95号汽油</option><option>98号汽油</option><option>柴油</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">加油量(L)</label>
              <input type="number" step="0.01" value={form.quantity} onChange={(e) => setForm({ ...form, quantity: e.target.value })}
                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500 outline-none" required />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">单价(元/L)</label>
              <input type="number" step="0.01" value={form.unit_price} onChange={(e) => setForm({ ...form, unit_price: e.target.value })}
                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500 outline-none" required />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">当前里程(km)</label>
              <input type="number" value={form.mileage} onChange={(e) => setForm({ ...form, mileage: e.target.value })}
                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500 outline-none" />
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

