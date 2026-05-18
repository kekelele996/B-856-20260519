<?php
echo 'Request Method: ' . $_SERVER['REQUEST_METHOD'] . PHP_EOL;
echo 'Content-Type: ' . ($_SERVER['CONTENT_TYPE'] ?? 'not set') . PHP_EOL;
$content = file_get_contents('php://input');
echo 'Raw Content: ' . $content . PHP_EOL;
echo 'Content Length: ' . strlen($content) . PHP_EOL;
