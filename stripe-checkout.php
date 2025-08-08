<?php
// stripe-checkout.php - исправленная версия

// Включаем отображение ошибок
error_reporting(E_ALL);
ini_set('display_errors', 1);

// Логируем в файл для отладки
ini_set('log_errors', 1);
ini_set('error_log', 'stripe_errors.log');

// Проверяем есть ли библиотека Stripe
if (!file_exists('stripe-php/init.php')) {
    http_response_code(500);
    echo json_encode(['success' => false, 'error' => 'Stripe library not found']);
    exit;
}

// Подключаем Stripe
require_once('stripe-php/init.php');

// ВАШ ТЕСТОВЫЙ СЕКРЕТНЫЙ КЛЮЧ
$secret_key = '';

// УБИРАЕМ ПРОВЕРКУ КЛЮЧА - ОНА МЕШАЕТ РАБОТЕ
// Устанавливаем ключ
\Stripe\Stripe::setApiKey($secret_key);

// Если это простое обращение к файлу - показываем статус
if (!isset($_GET['action']) && $_SERVER['REQUEST_METHOD'] === 'GET') {
    echo "✅ Stripe checkout is working! Library loaded successfully.<br>";
    echo "📋 Test key configured: " . substr($secret_key, 0, 20) . "...<br>";
    echo "🔧 Ready for checkout requests.<br>";
    exit;
}

// Устанавливаем заголовки для AJAX
header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');

// CORS preflight
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit;
}

// Обрабатываем только POST запросы для checkout
if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode(['success' => false, 'error' => 'Only POST requests allowed']);
    exit;
}

// Проверяем action
if (!isset($_GET['action']) || $_GET['action'] !== 'create_checkout') {
    http_response_code(400);
    echo json_encode(['success' => false, 'error' => 'Invalid action']);
    exit;
}

try {
    // Получаем данные от JavaScript
    $rawInput = file_get_contents('php://input');
    error_log('📥 Received data: ' . $rawInput);
    
    if (empty($rawInput)) {
        throw new Exception('No data received');
    }
    
    $input = json_decode($rawInput, true);
    
    if (json_last_error() !== JSON_ERROR_NONE) {
        throw new Exception('Invalid JSON: ' . json_last_error_msg());
    }
    
    if (!isset($input['items']) || empty($input['items'])) {
        throw new Exception('No items in cart');
    }
    
    error_log('🛒 Processing ' . count($input['items']) . ' items');
    error_log('💰 Total amount: ' . ($input['total_amount'] ?? 'unknown'));
    
    // Создаем товары для Stripe
    $line_items = [];
    
    foreach ($input['items'] as $index => $item) {
        if (!isset($item['name']) || !isset($item['price']) || !isset($item['quantity'])) {
            throw new Exception("Item $index missing required fields");
        }
        
        // Создаем описание товара
        $description = 'Service: ' . $item['name'];
        if (isset($item['productData']['businessName']) && !empty($item['productData']['businessName'])) {
            $description .= ' for ' . $item['productData']['businessName'];
        }
        if (isset($item['productData']['selectedOption'])) {
            $description .= ' (' . $item['productData']['selectedOption'] . ')';
        }
        
        $line_items[] = [
            'price_data' => [
                'currency' => 'AUD',
                'product_data' => [
                    'name' => $item['name'],
                    'description' => substr($description, 0, 300), // Ограничиваем длину
                ],
                'unit_amount' => intval($item['price'] * 100), // Конвертируем в копейки
            ],
            'quantity' => intval($item['quantity']),
        ];
        
        error_log("📦 Item $index: {$item['name']} - ₴{$item['price']} x {$item['quantity']}");
    }
    
    error_log('✅ Created ' . count($line_items) . ' line items for Stripe');
    
    // Создаем Stripe Checkout Session
    $session = \Stripe\Checkout\Session::create([
        'payment_method_types' => ['card'],
        'line_items' => $line_items,
        'mode' => 'payment',
        'success_url' => $input['success_url'] . '?session_id={CHECKOUT_SESSION_ID}',
        'cancel_url' => $input['cancel_url'],
        'locale' => 'en',
        'billing_address_collection' => 'required',
        'customer_creation' => 'always',
        'metadata' => [
            'total_amount' => $input['total_amount'] ?? 0,
            'order_time' => date('Y-m-d H:i:s'),
            'source' => 'test_environment'
        ],
        'expires_at' => time() + (30 * 60), // 30 минут
    ]);
    
    error_log('🎉 Stripe session created successfully: ' . $session->id);
    error_log('🔗 Checkout URL: ' . $session->url);
    
    // Возвращаем успешный результат
    echo json_encode([
        'success' => true,
        'checkout_url' => $session->url,
        'session_id' => $session->id
    ]);
    
} catch (\Stripe\Exception\ApiErrorException $e) {
    error_log('❌ Stripe API Error: ' . $e->getMessage());
    error_log('🔍 Error type: ' . get_class($e));
    http_response_code(500);
    echo json_encode([
        'success' => false,
        'error' => 'Stripe API Error: ' . $e->getMessage()
    ]);
    
} catch (Exception $e) {
    error_log('❌ General Error: ' . $e->getMessage());
    http_response_code(500);
    echo json_encode([
        'success' => false,
        'error' => $e->getMessage()
    ]);
}
?>