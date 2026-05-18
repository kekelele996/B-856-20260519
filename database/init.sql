SET NAMES utf8mb4;
SET FOREIGN_KEY_CHECKS = 0;

CREATE DATABASE IF NOT EXISTS `vehicle_manager` DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE `vehicle_manager`;

-- 用户表
DROP TABLE IF EXISTS `users`;
CREATE TABLE `users` (
    `id` INT AUTO_INCREMENT PRIMARY KEY,
    `username` VARCHAR(50) NOT NULL UNIQUE,
    `password` VARCHAR(255) NOT NULL,
    `role` ENUM('admin', 'dispatcher', 'driver', 'employee') DEFAULT 'employee',
    `name` VARCHAR(100) NOT NULL,
    `phone` VARCHAR(20),
    `department_id` INT,
    `status` TINYINT DEFAULT 1,
    `created_at` DATETIME DEFAULT CURRENT_TIMESTAMP,
    `updated_at` DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 单位表
DROP TABLE IF EXISTS `company`;
CREATE TABLE `company` (
    `id` INT AUTO_INCREMENT PRIMARY KEY,
    `name` VARCHAR(200) NOT NULL,
    `address` VARCHAR(500),
    `phone` VARCHAR(50),
    `contact_person` VARCHAR(100),
    `created_at` DATETIME DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 部门表
DROP TABLE IF EXISTS `department`;
CREATE TABLE `department` (
    `id` INT AUTO_INCREMENT PRIMARY KEY,
    `name` VARCHAR(100) NOT NULL,
    `parent_id` INT DEFAULT 0,
    `manager_id` INT,
    `status` TINYINT DEFAULT 1,
    `created_at` DATETIME DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 员工表
DROP TABLE IF EXISTS `employee`;
CREATE TABLE `employee` (
    `id` INT AUTO_INCREMENT PRIMARY KEY,
    `name` VARCHAR(100) NOT NULL,
    `department_id` INT,
    `position` VARCHAR(100),
    `phone` VARCHAR(20),
    `email` VARCHAR(100),
    `status` TINYINT DEFAULT 1,
    `created_at` DATETIME DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 司机表
DROP TABLE IF EXISTS `driver`;
CREATE TABLE `driver` (
    `id` INT AUTO_INCREMENT PRIMARY KEY,
    `name` VARCHAR(100) NOT NULL,
    `phone` VARCHAR(20) NOT NULL,
    `license_no` VARCHAR(50) NOT NULL,
    `license_expire` DATE,
    `status` TINYINT DEFAULT 1,
    `remark` VARCHAR(500),
    `created_at` DATETIME DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 车辆表
DROP TABLE IF EXISTS `vehicle`;
CREATE TABLE `vehicle` (
    `id` INT AUTO_INCREMENT PRIMARY KEY,
    `plate_number` VARCHAR(20) NOT NULL UNIQUE,
    `brand` VARCHAR(100),
    `model` VARCHAR(100),
    `color` VARCHAR(50),
    `purchase_date` DATE,
    `status` ENUM('available', 'in_use', 'maintenance', 'scrapped') DEFAULT 'available',
    `driver_id` INT,
    `fuel_type` VARCHAR(20),
    `insurance_expire` DATE,
    `annual_review_expire` DATE,
    `mileage` DECIMAL(10,2) DEFAULT 0,
    `remark` VARCHAR(500),
    `created_at` DATETIME DEFAULT CURRENT_TIMESTAMP,
    `updated_at` DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 用车申请单
DROP TABLE IF EXISTS `vehicle_request`;
CREATE TABLE `vehicle_request` (
    `id` INT AUTO_INCREMENT PRIMARY KEY,
    `request_no` VARCHAR(50) NOT NULL UNIQUE,
    `applicant_id` INT NOT NULL,
    `department_id` INT,
    `use_date` DATE NOT NULL,
    `use_time_start` TIME NOT NULL,
    `use_time_end` TIME NOT NULL,
    `destination` VARCHAR(500) NOT NULL,
    `purpose` TEXT NOT NULL,
    `passenger_count` INT DEFAULT 1,
    `need_driver` TINYINT DEFAULT 1,
    `assigned_driver_id` INT,
    `assigned_vehicle_id` INT,
    `status` ENUM('pending', 'approved', 'rejected', 'completed', 'cancelled') DEFAULT 'pending',
    `approver_id` INT,
    `approve_remark` VARCHAR(500),
    `created_at` DATETIME DEFAULT CURRENT_TIMESTAMP,
    `updated_at` DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 车辆调度单
DROP TABLE IF EXISTS `vehicle_dispatch`;
CREATE TABLE `vehicle_dispatch` (
    `id` INT AUTO_INCREMENT PRIMARY KEY,
    `dispatch_no` VARCHAR(50) NOT NULL UNIQUE,
    `vehicle_id` INT NOT NULL,
    `driver_id` INT,
    `use_date` DATE NOT NULL,
    `use_time_start` TIME NOT NULL,
    `use_time_end` TIME,
    `destination` VARCHAR(500) NOT NULL,
    `department_id` INT,
    `user_id` INT,
    `mileage_start` DECIMAL(10,2) DEFAULT 0,
    `mileage_end` DECIMAL(10,2) DEFAULT 0,
    `purpose` TEXT,
    `source_request_id` INT,
    `status` ENUM('in_progress', 'completed', 'cancelled') DEFAULT 'in_progress',
    `created_at` DATETIME DEFAULT CURRENT_TIMESTAMP,
    `updated_at` DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 费用单
DROP TABLE IF EXISTS `vehicle_expense`;
CREATE TABLE `vehicle_expense` (
    `id` INT AUTO_INCREMENT PRIMARY KEY,
    `expense_no` VARCHAR(50) NOT NULL UNIQUE,
    `vehicle_id` INT NOT NULL,
    `expense_type` ENUM('insurance', 'annual_review', 'fuel', 'maintenance', 'parking', 'toll', 'repair', 'other') NOT NULL,
    `expense_date` DATE NOT NULL,
    `amount` DECIMAL(10,2) NOT NULL,
    `description` VARCHAR(500),
    `invoice_no` VARCHAR(100),
    `handler_id` INT,
    `created_at` DATETIME DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 加油单
DROP TABLE IF EXISTS `vehicle_fueling`;
CREATE TABLE `vehicle_fueling` (
    `id` INT AUTO_INCREMENT PRIMARY KEY,
    `fueling_no` VARCHAR(50) NOT NULL UNIQUE,
    `vehicle_id` INT NOT NULL,
    `fueling_date` DATETIME NOT NULL,
    `fuel_station` VARCHAR(200),
    `fuel_type` VARCHAR(20),
    `quantity` DECIMAL(8,2) NOT NULL,
    `unit_price` DECIMAL(8,2) NOT NULL,
    `total_amount` DECIMAL(10,2) NOT NULL,
    `mileage` DECIMAL(10,2),
    `card_no` VARCHAR(50),
    `driver_id` INT,
    `remark` VARCHAR(500),
    `created_at` DATETIME DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 维修单
DROP TABLE IF EXISTS `vehicle_maintenance`;
CREATE TABLE `vehicle_maintenance` (
    `id` INT AUTO_INCREMENT PRIMARY KEY,
    `maintenance_no` VARCHAR(50) NOT NULL UNIQUE,
    `vehicle_id` INT NOT NULL,
    `maintenance_date` DATE NOT NULL,
    `maintenance_type` ENUM('repair', 'maintenance', 'inspection', 'other') NOT NULL,
    `maintenance_item` VARCHAR(200) NOT NULL,
    `repair_shop` VARCHAR(200),
    `repair_person` VARCHAR(100),
    `labor_cost` DECIMAL(10,2) DEFAULT 0,
    `parts_cost` DECIMAL(10,2) DEFAULT 0,
    `total_cost` DECIMAL(10,2) NOT NULL,
    `mileage` DECIMAL(10,2),
    `driver_id` INT,
    `remark` TEXT,
    `status` ENUM('pending', 'in_progress', 'completed') DEFAULT 'pending',
    `created_at` DATETIME DEFAULT CURRENT_TIMESTAMP,
    `updated_at` DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 储值单
DROP TABLE IF EXISTS `vehicle_prepaid`;
CREATE TABLE `vehicle_prepaid` (
    `id` INT AUTO_INCREMENT PRIMARY KEY,
    `prepaid_no` VARCHAR(50) NOT NULL UNIQUE,
    `card_no` VARCHAR(50) NOT NULL,
    `prepaid_date` DATE NOT NULL,
    `amount` DECIMAL(10,2) NOT NULL,
    `balance` DECIMAL(10,2),
    `handler_id` INT,
    `remark` VARCHAR(500),
    `created_at` DATETIME DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 营运单
DROP TABLE IF EXISTS `vehicle_operation`;
CREATE TABLE `vehicle_operation` (
    `id` INT AUTO_INCREMENT PRIMARY KEY,
    `operation_no` VARCHAR(50) NOT NULL UNIQUE,
    `vehicle_id` INT NOT NULL,
    `driver_id` INT,
    `operation_date` DATE NOT NULL,
    `start_mileage` DECIMAL(10,2) NOT NULL,
    `end_mileage` DECIMAL(10,2),
    `trip_count` INT DEFAULT 0,
    `revenue` DECIMAL(10,2) DEFAULT 0,
    `fuel_cost` DECIMAL(10,2) DEFAULT 0,
    `other_cost` DECIMAL(10,2) DEFAULT 0,
    `profit` DECIMAL(10,2),
    `remark` TEXT,
    `created_at` DATETIME DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 油补单
DROP TABLE IF EXISTS `vehicle_fuel_subsidy`;
CREATE TABLE `vehicle_fuel_subsidy` (
    `id` INT AUTO_INCREMENT PRIMARY KEY,
    `subsidy_no` VARCHAR(50) NOT NULL UNIQUE,
    `driver_id` INT NOT NULL,
    `subsidy_date` DATE NOT NULL,
    `subsidy_type` VARCHAR(50),
    `amount` DECIMAL(10,2) NOT NULL,
    `mileage` DECIMAL(10,2),
    `unit_price` DECIMAL(8,2),
    `approver_id` INT,
    `remark` VARCHAR(500),
    `created_at` DATETIME DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 初始化数据
-- 插入管理员账号 (密码: admin123)
INSERT INTO `users` (`username`, `password`, `role`, `name`) VALUES
('admin', '$2y$10$KO0aiep6X2ghPltM28Amcup4pueipGNH1ttN4H5fKVYqI6N57M.nG', 'admin', '系统管理员'),
('dispatcher', '$2y$10$KO0aiep6X2ghPltM28Amcup4pueipGNH1ttN4H5fKVYqI6N57M.nG', 'dispatcher', '调度员'),
('driver1', '$2y$10$KO0aiep6X2ghPltM28Amcup4pueipGNH1ttN4H5fKVYqI6N57M.nG', 'driver', '张司机'),
('employee1', '$2y$10$KO0aiep6X2ghPltM28Amcup4pueipGNH1ttN4H5fKVYqI6N57M.nG', 'employee', '普通员工');

-- 插入单位信息
INSERT INTO `company` (`name`, `address`, `phone`, `contact_person`) VALUES
('示例企业有限公司', '北京市朝阳区某某路100号', '010-12345678', '张三');

-- 插入部门
INSERT INTO `department` (`name`, `parent_id`) VALUES
('总公司', 0),
('行政部', 1),
('销售部', 1),
('技术部', 1);

-- 插入司机
INSERT INTO `driver` (`name`, `phone`, `license_no`, `license_expire`, `remark`) VALUES
('张司机', '13800138001', 'A212345678901', '2026-12-31', 'A1驾照，10年驾龄'),
('李司机', '13800138002', 'B212345678902', '2025-06-30', 'B1驾照，5年驾龄'),
('王司机', '13800138003', 'A212345678903', '2026-08-15', 'A2驾照，8年驾龄');

-- 插入车辆
INSERT INTO `vehicle` (`plate_number`, `brand`, `model`, `color`, `status`, `fuel_type`, `mileage`, `remark`) VALUES
('京A·12345', '大众', '帕萨特', '黑色', 'available', '汽油', 52000, '公司商务用车'),
('京B·67890', '丰田', '凯美瑞', '白色', 'available', '汽油', 38000, '接待用车'),
('京C·11111', '五菱', '宏光S', '银色', 'in_use', '汽油', 120000, '货运面包车'),
('京D·22222', '本田', '雅阁', '黑色', 'maintenance', '汽油', 65000, '维修中');

-- 插入部门负责人
UPDATE `department` SET `manager_id` = 1 WHERE `name` = '行政部';

-- 插入费用记录（最近6个月示例数据）
INSERT INTO `vehicle_expense` (`expense_no`, `vehicle_id`, `expense_type`, `expense_date`, `amount`, `description`) VALUES
('EXP202508001', 1, 'fuel', DATE_SUB(CURDATE(), INTERVAL 5 MONTH), 1200.00, '加油费用'),
('EXP202508002', 2, 'maintenance', DATE_SUB(CURDATE(), INTERVAL 5 MONTH), 800.00, '常规保养'),
('EXP202509001', 1, 'fuel', DATE_SUB(CURDATE(), INTERVAL 4 MONTH), 1500.00, '加油费用'),
('EXP202509002', 3, 'toll', DATE_SUB(CURDATE(), INTERVAL 4 MONTH), 350.00, '高速过路费'),
('EXP202510001', 2, 'fuel', DATE_SUB(CURDATE(), INTERVAL 3 MONTH), 1100.00, '加油费用'),
('EXP202510002', 1, 'parking', DATE_SUB(CURDATE(), INTERVAL 3 MONTH), 200.00, '停车费'),
('EXP202510003', 4, 'repair', DATE_SUB(CURDATE(), INTERVAL 3 MONTH), 2500.00, '刹车系统维修'),
('EXP202511001', 1, 'fuel', DATE_SUB(CURDATE(), INTERVAL 2 MONTH), 1300.00, '加油费用'),
('EXP202511002', 2, 'insurance', DATE_SUB(CURDATE(), INTERVAL 2 MONTH), 3200.00, '车辆保险'),
('EXP202511003', 3, 'fuel', DATE_SUB(CURDATE(), INTERVAL 2 MONTH), 1800.00, '加油费用'),
('EXP202512001', 1, 'fuel', DATE_SUB(CURDATE(), INTERVAL 1 MONTH), 1400.00, '加油费用'),
('EXP202512002', 2, 'maintenance', DATE_SUB(CURDATE(), INTERVAL 1 MONTH), 650.00, '更换机油'),
('EXP202512003', 4, 'annual_review', DATE_SUB(CURDATE(), INTERVAL 1 MONTH), 300.00, '年检费用'),
('EXP202601001', 1, 'fuel', CURDATE(), 1250.00, '加油费用'),
('EXP202601002', 3, 'toll', CURDATE(), 280.00, '高速过路费'),
('EXP202601003', 2, 'parking', CURDATE(), 150.00, '停车费');

SET FOREIGN_KEY_CHECKS = 1;
