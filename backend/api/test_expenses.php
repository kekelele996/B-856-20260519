<?php
$input = json_decode(file_get_contents('php://input'), true) ?? [];
error_log('Input: ' . print_r($input, true));
echo 'Input: ';
var_dump($input);
echo 'empty(vehicle_id): ' . (empty($input['vehicle_id']) ? 'true' : 'false') . PHP_EOL;
echo 'empty(amount): ' . (empty($input['amount']) ? 'true' : 'false') . PHP_EOL;
echo 'empty(expense_type): ' . (empty($input['expense_type']) ? 'true' : 'false') . PHP_EOL;
