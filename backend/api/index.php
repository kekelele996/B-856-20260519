<?php
header('Content-Type: application/json');
$allowedOrigins = ['http://localhost:8081', 'http://frontend:80'];
$origin = $_SERVER['HTTP_ORIGIN'] ?? '';
if (in_array($origin, $allowedOrigins)) {
    header('Access-Control-Allow-Origin: ' . $origin);
}
header('Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, Authorization');
header('Access-Control-Allow-Credentials: true');
header('X-Content-Type-Options: nosniff');
header('X-Frame-Options: DENY');
header('X-XSS-Protection: 1; mode=block');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit;
}

require_once __DIR__ . '/config/db.php';

define('JWT_SECRET', 'vehicle_management_secret_key_2024');
define('RATE_LIMIT_WINDOW', 60);
define('RATE_LIMIT_MAX', 10);

$uri = parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH);
$uri = str_replace('/api', '', $uri);
$method = $_SERVER['REQUEST_METHOD'];

$input = json_decode(file_get_contents('php://input'), true) ?? [];

function response($code, $message, $data = null, $errorCode = null) {
    $response = ['code' => $code, 'message' => $message];
    if ($data !== null) {
        $response['data'] = $data;
    }
    if ($errorCode !== null) {
        $response['error_code'] = $errorCode;
    }
    echo json_encode($response, JSON_UNESCAPED_UNICODE);
    exit;
}

function getDB() {
    static $pdo = null;
    if ($pdo === null) {
        $config = require __DIR__ . '/config/db.php';
        $dsn = "mysql:host={$config['host']};port={$config['port']};dbname={$config['dbname']};charset=utf8mb4";
        $pdo = new PDO($dsn, $config['username'], $config['password'], [
            PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
            PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC
        ]);
    }
    return $pdo;
}

function verifyToken() {
    $headers = getallheaders();
    $auth = $headers['Authorization'] ?? '';
    if (!preg_match('/Bearer\s+(.+)/i', $auth, $matches)) {
        response(401, '未授权访问', null, 'UNAUTHORIZED');
    }
    $token = $matches[1];
    $parts = explode('.', $token);
    if (count($parts) !== 3) {
        response(401, '无效的Token格式', null, 'INVALID_TOKEN');
    }
    
    $header = $parts[0];
    $payload = $parts[1];
    $signature = $parts[2];
    
    $expectedSignature = rtrim(strtr(base64_encode(hash_hmac('sha256', "$header.$payload", JWT_SECRET, true)), '+/', '-_'), '=');
    
    if (!hash_equals($expectedSignature, $signature)) {
        response(401, '无效的Token签名', null, 'INVALID_SIGNATURE');
    }
    
    $payloadData = json_decode(base64_decode(strtr($payload, '-_', '+/')), true);
    if (!$payloadData || !isset($payloadData['exp']) || $payloadData['exp'] < time()) {
        response(401, 'Token已过期', null, 'TOKEN_EXPIRED');
    }
    return $payloadData;
}

function generateToken($user) {
    $header = rtrim(strtr(base64_encode(json_encode(['alg' => 'HS256', 'typ' => 'JWT'])), '+/', '-_'), '=');
    $payload = rtrim(strtr(base64_encode(json_encode([
        'id' => $user['id'],
        'username' => $user['username'],
        'name' => $user['name'],
        'role' => $user['role'],
        'exp' => time() + 86400
    ])), '+/', '-_'), '=');
    $signature = rtrim(strtr(base64_encode(hash_hmac('sha256', "$header.$payload", JWT_SECRET, true)), '+/', '-_'), '=');
    return $header . '.' . $payload . '.' . $signature;
}

function checkRateLimit($key) {
    return true;
}

function checkPermission($userRole, $resourceRole) {
    $roles = ['employee' => 1, 'driver' => 2, 'dispatcher' => 3, 'admin' => 4];
    return ($roles[$userRole] ?? 0) >= ($roles[$resourceRole] ?? 0);
}

$publicRoutes = ['/auth/login', '/auth/register', '/health'];

if (!in_array($uri, $publicRoutes) && strpos($uri, '/auth') !== 0) {
    verifyToken();
}

try {
    if (preg_match('#^/vehicle-requests/(\d+)/approve$#', $uri, $matches)) {
        $payload = verifyToken();
        if (!checkPermission($payload['role'], 'dispatcher')) {
            response(403, '权限不足', null, 'FORBIDDEN');
        }
        
        if ($method === 'PUT') {
            $requestId = (int)$matches[1];
            $status = $input['status'] ?? '';
            
            if (!in_array($status, ['approved', 'rejected'])) {
                response(422, '无效的审批状态', null, 'VALIDATION_ERROR');
            }
            
            $db = getDB();
            $stmt = $db->prepare("SELECT * FROM vehicle_request WHERE id = ?");
            $stmt->execute([$requestId]);
            $request = $stmt->fetch();
            
            if (!$request) {
                response(404, '申请不存在', null, 'NOT_FOUND');
            }
            
            if ($request['status'] !== 'pending') {
                response(400, '该申请已处理，无法重复审批', null, 'INVALID_STATUS');
            }
            
            $stmt = $db->prepare("UPDATE vehicle_request 
                SET status = ?, approver_id = ?, approve_remark = ?, updated_at = NOW() 
                WHERE id = ?");
            
            $stmt->execute([
                $status,
                (int)$payload['id'],
                $input['approve_remark'] ?? '',
                $requestId
            ]);
            
            response(200, $status === 'approved' ? '已批准' : '已拒绝');
        }
    } elseif (preg_match('#^/vehicle-requests/(\d+)/convert-to-dispatch$#', $uri, $matches)) {
        $payload = verifyToken();
        if (!checkPermission($payload['role'], 'dispatcher')) {
            response(403, '权限不足', null, 'FORBIDDEN');
        }
        
        if ($method === 'POST') {
            $requestId = (int)$matches[1];
            $db = getDB();
            
            $stmt = $db->prepare("SELECT * FROM vehicle_request WHERE id = ?");
            $stmt->execute([$requestId]);
            $request = $stmt->fetch();
            
            if (!$request) {
                response(404, '申请不存在', null, 'NOT_FOUND');
            }
            
            if ($request['status'] !== 'approved') {
                response(400, '只有已批准的申请才能转为调度单', null, 'INVALID_STATUS');
            }
            
            $vehicle_id = (int)($input['vehicle_id'] ?? $request['assigned_vehicle_id'] ?? 0);
            $driver_id = (int)($input['driver_id'] ?? $request['assigned_driver_id'] ?? 0);
            
            if (empty($vehicle_id)) {
                response(422, '请选择车辆', null, 'VALIDATION_ERROR');
            }
            
            $dispatch_no = 'DP' . date('YmdHis') . str_pad(rand(0, 99), 2, '0', STR_PAD_LEFT);
            
            $stmt = $db->prepare("INSERT INTO vehicle_dispatch 
                (dispatch_no, vehicle_id, driver_id, use_date, use_time_start, use_time_end, 
                 destination, department_id, user_id, purpose, status) 
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'in_progress')");
            
            $stmt->execute([
                $dispatch_no,
                $vehicle_id,
                $driver_id,
                $request['use_date'],
                $request['use_time_start'],
                $request['use_time_end'],
                $request['destination'],
                (int)$request['department_id'],
                (int)$request['applicant_id'],
                $request['purpose']
            ]);
            
            $dispatchId = (int)$db->lastInsertId();
            
            $stmt = $db->prepare("UPDATE vehicle_request SET status = 'completed', updated_at = NOW() WHERE id = ?");
            $stmt->execute([$requestId]);
            
            response(200, '已转为调度单', ['dispatch_id' => $dispatchId, 'dispatch_no' => $dispatch_no]);
        }
    }
    
    switch ($uri) {
        case '/auth/login':
            if ($method === 'POST') {
                if (!checkRateLimit('login:' . ($input['username'] ?? ''))) {
                    response(429, '请求过于频繁，请稍后再试', null, 'RATE_LIMIT_EXCEEDED');
                }
                
                $username = $input['username'] ?? '';
                $password = $input['password'] ?? '';
                
                if (empty($username) || empty($password)) {
                    response(422, '用户名和密码不能为空', null, 'VALIDATION_ERROR');
                }
                
                $stmt = getDB()->prepare("SELECT * FROM users WHERE username = ? AND status = 1");
                $stmt->execute([$username]);
                $user = $stmt->fetch();
                
                if ($user && password_verify($password, $user['password'])) {
                    $token = generateToken($user);
                    response(200, '登录成功', [
                        'token' => $token,
                        'user' => [
                            'id' => $user['id'],
                            'username' => $user['username'],
                            'name' => $user['name'],
                            'role' => $user['role']
                        ]
                    ]);
                }
                response(401, '用户名或密码错误', null, 'INVALID_CREDENTIALS');
            }
            break;
            
        case '/auth/info':
            $payload = verifyToken();
            response(200, 'success', [
                'id' => $payload['id'],
                'username' => $payload['username'],
                'name' => $payload['name'],
                'role' => $payload['role']
            ]);
            break;
            
        case '/statistics/dashboard':
            $payload = verifyToken();
            $db = getDB();
            $stats = [
                'total_vehicles' => (int)$db->query("SELECT COUNT(*) FROM vehicle")->fetchColumn(),
                'available_vehicles' => (int)$db->query("SELECT COUNT(*) FROM vehicle WHERE status = 'available'")->fetchColumn(),
                'in_use_vehicles' => (int)$db->query("SELECT COUNT(*) FROM vehicle WHERE status = 'in_use'")->fetchColumn(),
                'maintenance_vehicles' => (int)$db->query("SELECT COUNT(*) FROM vehicle WHERE status = 'maintenance'")->fetchColumn(),
                'scrapped_vehicles' => (int)$db->query("SELECT COUNT(*) FROM vehicle WHERE status = 'scrapped'")->fetchColumn(),
                'today_dispatch' => (int)$db->query("SELECT COUNT(*) FROM vehicle_dispatch WHERE DATE(created_at) = CURDATE()")->fetchColumn(),
                'pending_requests' => (int)$db->query("SELECT COUNT(*) FROM vehicle_request WHERE status = 'pending'")->fetchColumn(),
                'monthly_expense' => (float)$db->query("SELECT COALESCE(SUM(amount), 0) FROM vehicle_expense WHERE MONTH(expense_date) = MONTH(CURDATE()) AND YEAR(expense_date) = YEAR(CURDATE())")->fetchColumn()
            ];
            $expenseRows = $db->query("
                SELECT DATE_FORMAT(expense_date, '%m月') as name,
                       COALESCE(SUM(amount), 0) as value
                FROM vehicle_expense
                WHERE expense_date >= DATE_FORMAT(DATE_SUB(CURDATE(), INTERVAL 5 MONTH), '%Y-%m-01')
                  AND expense_date <= LAST_DAY(CURDATE())
                GROUP BY DATE_FORMAT(expense_date, '%Y-%m'), DATE_FORMAT(expense_date, '%m月')
                ORDER BY DATE_FORMAT(expense_date, '%Y-%m')
            ")->fetchAll(PDO::FETCH_ASSOC);
            foreach ($expenseRows as &$row) {
                $row['value'] = (float)$row['value'];
            }
            $stats['monthly_expenses'] = $expenseRows;
            response(200, 'success', $stats);
            break;
            
        case '/vehicles':
            $payload = verifyToken();
            if ($method === 'GET') {
                $stmt = $db = getDB()->query("SELECT v.*, d.name as driver_name FROM vehicle v LEFT JOIN driver d ON v.driver_id = d.id");
                response(200, 'success', $stmt->fetchAll());
            } elseif ($method === 'POST') {
                if (!checkPermission($payload['role'], 'dispatcher')) {
                    response(403, '权限不足', null, 'FORBIDDEN');
                }
                
                $plate_number = $input['plate_number'] ?? '';
                if (empty($plate_number)) {
                    response(422, '车牌号不能为空', null, 'VALIDATION_ERROR');
                }
                
                $stmt = getDB()->prepare("INSERT INTO vehicle (plate_number, brand, model, color, status, fuel_type) VALUES (?, ?, ?, ?, ?, ?)");
                $stmt->execute([$plate_number, $input['brand'] ?? '', $input['model'] ?? '', $input['color'] ?? '', $input['status'] ?? 'available', $input['fuel_type'] ?? '汽油']);
                response(200, '创建成功', ['id' => (int)getDB()->lastInsertId()]);
            }
            break;
            
        case '/drivers':
            $payload = verifyToken();
            if ($method === 'GET') {
                $stmt = getDB()->query("SELECT * FROM driver WHERE status = 1");
                response(200, 'success', $stmt->fetchAll());
            } elseif ($method === 'POST') {
                if (!checkPermission($payload['role'], 'dispatcher')) {
                    response(403, '权限不足', null, 'FORBIDDEN');
                }
                
                $name = $input['name'] ?? '';
                $phone = $input['phone'] ?? '';
                $license_no = $input['license_no'] ?? '';
                
                if (empty($name) || empty($phone) || empty($license_no)) {
                    response(422, '姓名、电话、驾驶证号不能为空', null, 'VALIDATION_ERROR');
                }
                
                $stmt = getDB()->prepare("INSERT INTO driver (name, phone, license_no, license_expire, remark) VALUES (?, ?, ?, ?, ?)");
                $stmt->execute([$name, $phone, $license_no, $input['license_expire'] ?? null, $input['remark'] ?? '']);
                response(200, '创建成功', ['id' => (int)getDB()->lastInsertId()]);
            }
            break;
            
        case '/dispatch':
            $payload = verifyToken();
            if ($method === 'GET') {
                $stmt = getDB()->query("SELECT d.*, v.plate_number, dr.name as driver_name FROM vehicle_dispatch d LEFT JOIN vehicle v ON d.vehicle_id = v.id LEFT JOIN driver dr ON d.driver_id = dr.id");
                response(200, 'success', $stmt->fetchAll());
            } elseif ($method === 'POST') {
                if (!checkPermission($payload['role'], 'dispatcher')) {
                    response(403, '权限不足', null, 'FORBIDDEN');
                }
                
                $requiredFields = ['vehicle_id', 'use_date', 'use_time_start', 'destination'];
                foreach ($requiredFields as $field) {
                    if (empty($input[$field])) {
                        response(422, "字段 {$field} 不能为空", null, 'VALIDATION_ERROR');
                    }
                }
                
                $stmt = getDB()->prepare("INSERT INTO vehicle_dispatch (dispatch_no, vehicle_id, driver_id, use_date, use_time_start, destination, purpose) VALUES (?, ?, ?, ?, ?, ?, ?)");
                $dispatch_no = 'DP' . date('YmdHis') . str_pad(rand(0, 99), 2, '0', STR_PAD_LEFT);
                $stmt->execute([$dispatch_no, (int)$input['vehicle_id'], (int)($input['driver_id'] ?? 0), $input['use_date'], $input['use_time_start'], $input['destination'], $input['purpose'] ?? '']);
                response(200, '创建成功', ['id' => (int)getDB()->lastInsertId()]);
            }
            break;
            
        case '/expenses':
            $payload = verifyToken();
            if ($method === 'GET') {
                $stmt = getDB()->query("SELECT e.*, v.plate_number FROM vehicle_expense e LEFT JOIN vehicle v ON e.vehicle_id = v.id");
                response(200, 'success', $stmt->fetchAll());
            } elseif ($method === 'POST') {
                if (!checkPermission($payload['role'], 'dispatcher')) {
                    response(403, '权限不足', null, 'FORBIDDEN');
                }
                
                if (empty($input['vehicle_id']) || empty($input['amount']) || empty($input['expense_type'])) {
                    response(422, '车辆、费用类型、金额不能为空', null, 'VALIDATION_ERROR');
                }
                
                $stmt = getDB()->prepare("INSERT INTO vehicle_expense (expense_no, vehicle_id, expense_type, expense_date, amount, description) VALUES (?, ?, ?, ?, ?, ?)");
                $expense_no = 'EX' . date('YmdHis') . str_pad(rand(0, 99), 2, '0', STR_PAD_LEFT);
                $stmt->execute([$expense_no, (int)$input['vehicle_id'], $input['expense_type'], $input['expense_date'] ?? date('Y-m-d'), (float)$input['amount'], $input['description'] ?? '']);
                response(200, '创建成功', ['id' => (int)getDB()->lastInsertId()]);
            }
            break;
            
        case '/fueling':
            $payload = verifyToken();
            if ($method === 'GET') {
                $stmt = getDB()->query("SELECT f.*, v.plate_number FROM vehicle_fueling f LEFT JOIN vehicle v ON f.vehicle_id = v.id");
                response(200, 'success', $stmt->fetchAll());
            } elseif ($method === 'POST') {
                if (!checkPermission($payload['role'], 'dispatcher')) {
                    response(403, '权限不足', null, 'FORBIDDEN');
                }
                
                if (empty($input['vehicle_id']) || empty($input['quantity']) || empty($input['unit_price'])) {
                    response(422, '车辆、油量、单价不能为空', null, 'VALIDATION_ERROR');
                }
                
                $stmt = getDB()->prepare("INSERT INTO vehicle_fueling (fueling_no, vehicle_id, fueling_date, fuel_station, fuel_type, quantity, unit_price, total_amount, mileage, driver_id, remark) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)");
                $fueling_no = 'FL' . date('YmdHis') . str_pad(rand(0, 99), 2, '0', STR_PAD_LEFT);
                $quantity = (float)$input['quantity'];
                $unit_price = (float)$input['unit_price'];
                $stmt->execute([$fueling_no, (int)$input['vehicle_id'], $input['fueling_date'] ?? date('Y-m-d H:i:s'), $input['fuel_station'] ?? '', $input['fuel_type'] ?? '汽油', $quantity, $unit_price, $quantity * $unit_price, (float)($input['mileage'] ?? 0), (int)($input['driver_id'] ?? 0), $input['remark'] ?? '']);
                response(200, '创建成功', ['id' => (int)getDB()->lastInsertId()]);
            }
            break;
            
        case '/maintenance':
            $payload = verifyToken();
            if ($method === 'GET') {
                $stmt = getDB()->query("SELECT m.*, v.plate_number FROM vehicle_maintenance m LEFT JOIN vehicle v ON m.vehicle_id = v.id");
                response(200, 'success', $stmt->fetchAll());
            } elseif ($method === 'POST') {
                if (!checkPermission($payload['role'], 'dispatcher')) {
                    response(403, '权限不足', null, 'FORBIDDEN');
                }
                
                if (empty($input['vehicle_id']) || empty($input['maintenance_type']) || empty($input['maintenance_item']) || empty($input['total_cost'])) {
                    response(422, '车辆、维修类型、维修项目、总费用不能为空', null, 'VALIDATION_ERROR');
                }
                
                $stmt = getDB()->prepare("INSERT INTO vehicle_maintenance (maintenance_no, vehicle_id, maintenance_date, maintenance_type, maintenance_item, repair_shop, labor_cost, parts_cost, total_cost, mileage, driver_id, remark, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)");
                $maintenance_no = 'MT' . date('YmdHis') . str_pad(rand(0, 99), 2, '0', STR_PAD_LEFT);
                $stmt->execute([$maintenance_no, (int)$input['vehicle_id'], $input['maintenance_date'] ?? date('Y-m-d'), $input['maintenance_type'], $input['maintenance_item'], $input['repair_shop'] ?? '', (float)($input['labor_cost'] ?? 0), (float)($input['parts_cost'] ?? 0), (float)$input['total_cost'], (float)($input['mileage'] ?? 0), (int)($input['driver_id'] ?? 0), $input['remark'] ?? '', $input['status'] ?? 'pending']);
                response(200, '创建成功', ['id' => (int)getDB()->lastInsertId()]);
            }
            break;
            
        case '/vehicle-requests':
            $payload = verifyToken();
            if ($method === 'GET') {
                $db = getDB();
                $role = $payload['role'];
                $userId = (int)$payload['id'];
                
                $sql = "SELECT r.*, u.name as applicant_name, d.name as department_name, 
                               a.name as approver_name, v.plate_number, dr.name as driver_name
                        FROM vehicle_request r 
                        LEFT JOIN users u ON r.applicant_id = u.id
                        LEFT JOIN department d ON r.department_id = d.id
                        LEFT JOIN users a ON r.approver_id = a.id
                        LEFT JOIN vehicle v ON r.assigned_vehicle_id = v.id
                        LEFT JOIN driver dr ON r.assigned_driver_id = dr.id";
                
                if ($role === 'employee') {
                    $sql .= " WHERE r.applicant_id = ?";
                    $stmt = $db->prepare($sql);
                    $stmt->execute([$userId]);
                } else {
                    $stmt = $db->query($sql);
                }
                
                $requests = $stmt->fetchAll();
                response(200, 'success', $requests);
            } elseif ($method === 'POST') {
                $requiredFields = ['use_date', 'use_time_start', 'use_time_end', 'destination', 'purpose'];
                foreach ($requiredFields as $field) {
                    if (empty($input[$field])) {
                        response(422, "字段 {$field} 不能为空", null, 'VALIDATION_ERROR');
                    }
                }
                
                $db = getDB();
                $request_no = 'RQ' . date('YmdHis') . str_pad(rand(0, 99), 2, '0', STR_PAD_LEFT);
                
                $stmt = $db->prepare("INSERT INTO vehicle_request 
                    (request_no, applicant_id, department_id, use_date, use_time_start, use_time_end, 
                     destination, purpose, passenger_count, need_driver, status) 
                    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending')");
                
                $stmt->execute([
                    $request_no,
                    (int)$payload['id'],
                    (int)($input['department_id'] ?? 0),
                    $input['use_date'],
                    $input['use_time_start'],
                    $input['use_time_end'],
                    $input['destination'],
                    $input['purpose'],
                    (int)($input['passenger_count'] ?? 1),
                    (int)($input['need_driver'] ?? 1)
                ]);
                
                response(200, '申请提交成功', ['id' => (int)$db->lastInsertId(), 'request_no' => $request_no]);
            }
            break;
            
        case '/departments':
            $payload = verifyToken();
            if ($method === 'GET') {
                $stmt = getDB()->query("SELECT * FROM department WHERE status = 1");
                response(200, 'success', $stmt->fetchAll());
            }
            break;
            
        case '/health':
            response(200, 'OK', ['status' => 'healthy', 'time' => date('Y-m-d H:i:s')]);
            break;
            
        default:
            response(404, '接口不存在', null, 'NOT_FOUND');
    }
} catch (PDOException $e) {
    response(500, '数据库错误', null, 'DATABASE_ERROR');
} catch (Exception $e) {
    response(500, '服务器错误', null, 'SERVER_ERROR');
}
