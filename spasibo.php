<?php
header("Content-Type: application/json; charset=UTF-8");
header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Methods: POST, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type");

if ($_SERVER['REQUEST_METHOD'] == 'OPTIONS') {
    exit(0);
}

$input = file_get_contents("php://input");
$data = json_decode($input, true);

if (!$data) {
    echo json_encode(['ok' => false, 'error' => 'Invalid JSON data']);
    exit;
}

// Get data from request
$name = trim($data['name'] ?? '');
$phone = trim($data['phone'] ?? '');
$email = trim($data['email'] ?? '');
$service = trim($data['service'] ?? 'Contact Form');
$time = trim($data['time'] ?? 'Any time');
$message = trim($data['message'] ?? '—');

// Validate required fields
if (empty($name) || empty($phone)) {
    echo json_encode(['ok' => false, 'error' => 'Name and phone are required fields']);
    exit;
}

// Your Telegram Bot Token and Chat ID
$token = ""; 
$chat_id = ""; 

// Build message text
$text = "<b>🆕 New Request - 5-Stars Reviews</b>\n\n";
$text .= "<b>👤 Name:</b> {$name}\n";
$text .= "<b>📞 Phone:</b> {$phone}\n";

if (!empty($email)) {
    $text .= "<b>📧 Email:</b> {$email}\n";
}

$text .= "<b>🛠️ Service:</b> {$service}\n";
$text .= "<b>🕒 Call Time:</b> {$time}\n";
$text .= "<b>💬 Message:</b> {$message}\n";

$text .= "\n<b>📅 Date:</b> " . date("d.m.Y H:i:s");
$text .= "\n<b>🌐 IP:</b> " . ($_SERVER['HTTP_X_FORWARDED_FOR'] ?? $_SERVER['REMOTE_ADDR'] ?? 'Unknown');

// Add user agent info
$user_agent = $_SERVER['HTTP_USER_AGENT'] ?? '';
if (strpos($user_agent, 'Mobile') !== false) {
    $text .= "\n<b>📱 Device:</b> Mobile";
} elseif (strpos($user_agent, 'Tablet') !== false) {
    $text .= "\n<b>📱 Device:</b> Tablet";
} else {
    $text .= "\n<b>💻 Device:</b> Desktop";
}

// Send to Telegram
$response = file_get_contents("https://api.telegram.org/bot{$token}/sendMessage?" . http_build_query([
    'chat_id' => $chat_id,
    'text' => $text,
    'parse_mode' => 'HTML'
]));

$result = json_decode($response, true);

// Log for debugging (optional)
error_log("Telegram API Response: " . $response);

if ($result && $result['ok']) {
    echo json_encode([
        'ok' => true, 
        'message' => 'Message sent successfully',
        'telegram_message_id' => $result['result']['message_id'] ?? null
    ]);
} else {
    $error_description = $result['description'] ?? 'Unknown error';
    error_log("Telegram API Error: " . $error_description);
    
    echo json_encode([
        'ok' => false, 
        'error' => 'Failed to send message to Telegram',
        'details' => $error_description
    ]);
}
?>