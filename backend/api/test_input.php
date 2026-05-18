<?php
// Read input at the very beginning
$raw = file_get_contents('php://input');
$parsed = json_decode($raw, true);
echo 'Raw: ' . $raw . PHP_EOL;
echo 'Parsed: ';
var_dump($parsed);
