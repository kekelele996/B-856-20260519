# 企业车辆管理系统

## 🧭 Project Type

**A) FULLSTACK_WEB** (frontend + backend + database)

## 🚀 How to Run (QA)

```bash
docker compose up
```

**不需要任何额外参数！**

## Services

| Service | URL | 说明 |
|---------|-----|------|
| Frontend | http://localhost:8081 | 登录页面 |
| Backend API | http://localhost:8080/api | REST API |
| Database | localhost:3307 | MySQL 8.0 |

## 测试账号

| 用户名 | 密码 | 角色 |
|--------|------|------|
| admin | admin123 | 管理员 |
| dispatcher | admin123 | 调度员 |
| driver1 | admin123 | 司机 |

## 功能模块

- [x] 用户登录/登出 (JWT认证)
- [x] 仪表盘 (数据统计 + 图表)
- [x] 车辆管理 (CRUD)
- [x] 司机管理 (CRUD)
- [x] 调度管理 (派车单)
- [x] 费用管理 (费用记录)
- [x] 加油记录 (加油管理)
- [x] 数据报表 (可视化图表)

## 技术栈

- Frontend: React 18 + TypeScript + Tailwind CSS + Recharts
- Backend: PHP 8.2 + Apache
- Database: MySQL 8.0
- Docker: Nginx + PHP-FPM + MySQL

## 初始化数据说明

系统启动后自动初始化以下数据：

| 数据类型 | 数量 | 说明 |
|----------|------|------|
| 车辆 | 4辆 | 可用2辆、使用中1辆、维修中1辆 |
| 司机 | 3人 | 张司机、李司机、王司机 |
| 费用记录 | 16条 | 最近6个月的费用数据 |
| 用户账号 | 4个 | admin、dispatcher、driver1、employee1 |

仪表盘图表数据均来源于数据库真实数据：
- **饼图**：显示车辆状态分布（可用/使用中/维修中/已报废）
- **柱状图**：显示最近6个月的费用统计

## 验证步骤

1. 访问 http://localhost:8081 查看登录页
2. 使用 admin/admin123 登录
3. 查看仪表盘数据（统计卡片、饼图、柱状图）
4. 进入车辆管理验证车辆数量与状态
5. 进入费用管理查看费用记录
6. 测试各管理功能的添加按钮

## Docker Compose

```yaml
services:
  db:          # MySQL 8.0 (端口 3307)
  backend:     # PHP + Apache (端口 8080)
  frontend:    # Nginx (端口 8081)
```

## 截图证据

位于 `evidence/screenshots/` 目录：

| 文件 | 内容 |
|------|------|
| `01_login_page.png` | 登录页面 |
| `10_dashboard_with_charts.png` | 仪表盘（含图表） |
| `03_vehicles.png` | 车辆管理页面 |
| `04_drivers.png` | 司机管理页面 |
| `05_dispatch.png` | 调度管理页面 |
| `09_expenses_with_data.png` | 费用管理页面 |
| `07_fueling.png` | 加油记录页面 |
| `08_fueling_modal.png` | 添加功能弹窗 |
