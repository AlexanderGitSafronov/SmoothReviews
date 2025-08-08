<?php
// telegram-order.php - Отправка заказов в Telegram после успешной оплаты

header("Content-Type: application/json; charset=UTF-8");
header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Methods: POST, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type");

// Обработка CORS preflight
if ($_SERVER['REQUEST_METHOD'] == 'OPTIONS') {
    exit(0);
}

// Включаем логирование ошибок
error_reporting(E_ALL);
ini_set('log_errors', 1);
ini_set('error_log', 'telegram_orders.log');

// Получаем данные запроса
$input = file_get_contents("php://input");
$data = json_decode($input, true);

if (!$data) {
    error_log("Invalid JSON data received: " . $input);
    echo json_encode(['ok' => false, 'error' => 'Invalid JSON data']);
    exit;
}

// Логируем полученные данные
error_log("Order data received: " . json_encode($data, JSON_PRETTY_PRINT));

// Telegram Bot конфигурация
$token = "";
$chat_id = "";

// Генерируем номер заказа
$order_number = 'ORD-' . date('Ymd') . '-' . strtoupper(substr(md5(uniqid()), 0, 6));

// Извлекаем данные заказа
$session_id = $data['session_id'] ?? 'unknown';
$payment_intent = $data['payment_intent'] ?? 'unknown';
$amount_total = $data['amount_total'] ?? 0;
$currency = strtoupper($data['currency'] ?? 'A$');
$customer_email = $data['customer_email'] ?? '';
$customer_name = $data['customer_name'] ?? '';
$items = $data['items'] ?? [];

// Функция для форматирования данных товара
function formatProductData($productData, $serviceName) {
    if (empty($productData) || !is_array($productData)) {
        return "ℹ️ <i>Product details will be provided during order processing</i>";
    }
    
    $details = [];
    
    // Google 5-Star Reviews
    if (strpos($serviceName, 'Google 5-Star Reviews') !== false) {
        if (!empty($productData['googleMapsLink'])) {
            $details[] = "🗺️ <b>Google Maps:</b> " . htmlspecialchars($productData['googleMapsLink']);
        }
        if (!empty($productData['businessName'])) {
            $details[] = "🏢 <b>Business:</b> " . htmlspecialchars($productData['businessName']);
        }
        if (!empty($productData['selectedOption'])) {
            $option = $productData['selectedOption'] === 'you-write' ? 'Customer will write' : 'We will write';
            $details[] = "✍️ <b>Review Type:</b> " . $option;
        }
        if (!empty($productData['reviewText']) && $productData['selectedOption'] === 'you-write') {
            $reviewText = htmlspecialchars(substr($productData['reviewText'], 0, 200));
            if (strlen($productData['reviewText']) > 200) $reviewText .= '...';
            $details[] = "📝 <b>Review Text:</b> " . $reviewText;
        }
        if (!empty($productData['reviewNumber'])) {
            $details[] = "🔢 <b>Number of Reviews:</b> " . htmlspecialchars($productData['reviewNumber']);
        }
    }
    // Remove Negative Reviews
    elseif (strpos($serviceName, 'Remove Negative Reviews') !== false) {
        if (!empty($productData['reviewLink'])) {
            $details[] = "🔗 <b>Review Link:</b> " . htmlspecialchars($productData['reviewLink']);
        }
    }
    // 1-Star Reviews For Competitors
    elseif (strpos($serviceName, '1-Star Reviews For Competitors') !== false) {
        if (!empty($productData['googleMapsLink'])) {
            $details[] = "🗺️ <b>Competitor Google Maps:</b> " . htmlspecialchars($productData['googleMapsLink']);
        }
        if (!empty($productData['selectedOption'])) {
            $option = $productData['selectedOption'] === 'you-write' ? 'Customer will write' : 'We will write';
            $details[] = "✍️ <b>Review Type:</b> " . $option;
        }
        if (!empty($productData['reviewText']) && $productData['selectedOption'] === 'you-write') {
            $reviewText = htmlspecialchars(substr($productData['reviewText'], 0, 200));
            if (strlen($productData['reviewText']) > 200) $reviewText .= '...';
            $details[] = "📝 <b>Review Text:</b> " . $reviewText;
        }
        if (!empty($productData['reviewNumber'])) {
            $details[] = "🔢 <b>Number of Reviews:</b> " . htmlspecialchars($productData['reviewNumber']);
        }
    }
    // Delete Google Business
    elseif (strpos($serviceName, 'Delete Google Business') !== false) {
        if (!empty($productData['businessLink'])) {
            $details[] = "🔗 <b>Business Link:</b> " . htmlspecialchars($productData['businessLink']);
        }
    }
    // Trustpilot 5-Star Reviews
    elseif (strpos($serviceName, 'Trustpilot 5-Star Reviews') !== false) {
        if (!empty($productData['websiteAddress'])) {
            $details[] = "🌐 <b>Website:</b> " . htmlspecialchars($productData['websiteAddress']);
        }
        if (!empty($productData['businessName'])) {
            $details[] = "🏢 <b>Business:</b> " . htmlspecialchars($productData['businessName']);
        }
        if (!empty($productData['selectedOption'])) {
            $option = $productData['selectedOption'] === 'you-write' ? 'Customer will write' : 'We will write';
            $details[] = "✍️ <b>Review Type:</b> " . $option;
        }
        if (!empty($productData['reviewText']) && $productData['selectedOption'] === 'you-write') {
            $reviewText = htmlspecialchars(substr($productData['reviewText'], 0, 200));
            if (strlen($productData['reviewText']) > 200) $reviewText .= '...';
            $details[] = "📝 <b>Review Text:</b> " . $reviewText;
        }
        if (!empty($productData['reviewNumber'])) {
            $details[] = "🔢 <b>Number of Reviews:</b> " . htmlspecialchars($productData['reviewNumber']);
        }
    }
    
    return empty($details) ? "ℹ️ <i>Product details will be provided during order processing</i>" : implode("\n", $details);
}

// Начинаем формирование сообщения
$message = "🎉 <b>NEW PAID ORDER - 5-Stars Reviews Service</b>\n\n";
$message .= "📋 <b>Order Number:</b> <code>{$order_number}</code>\n";
$message .= "💳 <b>Payment Session:</b> <code>{$session_id}</code>\n\n";

// Информация о клиенте
if (!empty($customer_name)) {
    $message .= "👤 <b>Customer:</b> " . htmlspecialchars($customer_name) . "\n";
}
if (!empty($customer_email)) {
    $message .= "📧 <b>Email:</b> " . htmlspecialchars($customer_email) . "\n";
}

// Информация об оплате
$formatted_amount = number_format($amount_total / 100, 2); // Stripe использует центы
$message .= "💰 <b>Total Paid:</b> {$formatted_amount} {$currency}\n\n";

// Список заказанных услуг
$message .= "🛒 <b>ORDERED SERVICES:</b>\n";
$message .= "━━━━━━━━━━━━━━━━━━━━━━━━\n\n";

$service_count = 1;
$total_items = 0;

foreach ($items as $item) {
    $item_name = htmlspecialchars($item['name'] ?? 'Unknown Service');
    $item_quantity = intval($item['quantity'] ?? 1);
    $item_price = floatval($item['price'] ?? 0);
    $item_total = $item_price * $item_quantity;
    $productData = $item['productData'] ?? [];
    
    $total_items += $item_quantity;
    
    $message .= "🔸 <b>Service #{$service_count}:</b> {$item_name}\n";
    $message .= "📊 <b>Quantity:</b> {$item_quantity} x {$item_price} {$currency} = {$item_total} {$currency}\n\n";
    
    // Добавляем детали товара
    $product_details = formatProductData($productData, $item_name);
    $message .= $product_details . "\n\n";
    
    $message .= "─────────────────────────\n\n";
    $service_count++;
}

// Итоговая информация
$message .= "📈 <b>ORDER SUMMARY:</b>\n";
$message .= "🔢 <b>Total Services:</b> {$total_items}\n";
$message .= "💸 <b>Total Amount:</b> {$formatted_amount} {$currency}\n";
$message .= "✅ <b>Payment Status:</b> PAID\n\n";

// Системная информация
$message .= "📅 <b>Order Date:</b> " . date("d.m.Y H:i:s") . "\n";
$message .= "🌐 <b>Customer IP:</b> " . ($_SERVER['HTTP_X_FORWARDED_FOR'] ?? $_SERVER['REMOTE_ADDR'] ?? 'Unknown') . "\n";

// Определяем устройство клиента
$user_agent = $_SERVER['HTTP_USER_AGENT'] ?? '';
if (strpos($user_agent, 'Mobile') !== false) {
    $message .= "📱 <b>Device:</b> Mobile\n";
} elseif (strpos($user_agent, 'Tablet') !== false) {
    $message .= "📱 <b>Device:</b> Tablet\n";
} else {
    $message .= "💻 <b>Device:</b> Desktop\n";
}

$message .= "\n🚀 <b>Please process this order promptly!</b>";

// Логируем сообщение перед отправкой
error_log("Sending message to Telegram: " . $message);

// Отправляем сообщение в Telegram
$telegram_url = "https://api.telegram.org/bot{$token}/sendMessage";
$telegram_data = [
    'chat_id' => $chat_id,
    'text' => $message,
    'parse_mode' => 'HTML',
    'disable_web_page_preview' => true
];

$context = stream_context_create([
    'http' => [
        'method' => 'POST',
        'header' => 'Content-Type: application/x-www-form-urlencoded',
        'content' => http_build_query($telegram_data)
    ]
]);

$response = file_get_contents($telegram_url, false, $context);
$result = json_decode($response, true);

// Логируем ответ от Telegram
error_log("Telegram API Response: " . $response);

// Возвращаем результат
if ($result && $result['ok']) {
    $success_response = [
        'ok' => true,
        'message' => 'Order sent to Telegram successfully',
        'order_number' => $order_number,
        'telegram_message_id' => $result['result']['message_id'] ?? null,
        'items_count' => count($items),
        'total_amount' => $formatted_amount,
        'currency' => $currency
    ];
    
    error_log("Order successfully sent: " . json_encode($success_response));
    echo json_encode($success_response);
} else {
    $error_description = $result['description'] ?? 'Unknown Telegram API error';
    error_log("Telegram API Error: " . $error_description);
    
    $error_response = [
        'ok' => false,
        'error' => 'Failed to send order to Telegram',
        'details' => $error_description,
        'order_number' => $order_number
    ];
    
    echo json_encode($error_response);
}
?>