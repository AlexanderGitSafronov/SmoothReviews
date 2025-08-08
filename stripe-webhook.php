<?php
// stripe-webhook.php - Обработчик Stripe webhook для получения дополнительной информации о платежах

// Логирование
error_reporting(E_ALL);
ini_set('log_errors', 1);
ini_set('error_log', 'stripe_webhook.log');

// Подключаем Stripe
require_once('stripe-php/init.php');

// Ваш webhook secret (получите его из Stripe Dashboard)
$endpoint_secret = 'whsec_your_webhook_secret_here'; // ЗАМЕНИТЕ НА ВАВАШ РЕАЛЬНЫЙ WEBHOOK SECRET

// Ваш секретный ключ
$secret_key = '';
\Stripe\Stripe::setApiKey($secret_key);

// Получаем тело запроса и подпись
$payload = @file_get_contents('php://input');
$sig_header = $_SERVER['HTTP_STRIPE_SIGNATURE'] ?? '';

error_log('Webhook received. Payload length: ' . strlen($payload));
error_log('Signature header: ' . $sig_header);

try {
    // Проверяем подпись webhook (если у вас настроен webhook secret)
    if (!empty($endpoint_secret) && $endpoint_secret !== 'whsec_your_webhook_secret_here') {
        $event = \Stripe\Webhook::constructEvent($payload, $sig_header, $endpoint_secret);
    } else {
        // Если webhook secret не настроен, просто парсим JSON
        $event = json_decode($payload, true);
        if (json_last_error() !== JSON_ERROR_NONE) {
            throw new Exception('Invalid JSON payload');
        }
    }
    
    error_log('Event type: ' . $event['type']);
    error_log('Event data: ' . json_encode($event['data'], JSON_PRETTY_PRINT));
    
    // Обрабатываем различные типы событий
    switch ($event['type']) {
        case 'checkout.session.completed':
            handleCheckoutCompleted($event['data']['object']);
            break;
            
        case 'payment_intent.succeeded':
            handlePaymentSucceeded($event['data']['object']);
            break;
            
        case 'payment_intent.payment_failed':
            handlePaymentFailed($event['data']['object']);
            break;
            
        default:
            error_log('Unhandled event type: ' . $event['type']);
    }
    
    // Возвращаем успешный ответ
    http_response_code(200);
    echo json_encode(['received' => true]);
    
} catch (\Stripe\Exception\SignatureVerificationException $e) {
    error_log('Webhook signature verification failed: ' . $e->getMessage());
    http_response_code(400);
    echo json_encode(['error' => 'Invalid signature']);
    
} catch (Exception $e) {
    error_log('Webhook error: ' . $e->getMessage());
    http_response_code(400);
    echo json_encode(['error' => $e->getMessage()]);
}

// Функция обработки завершенного checkout
function handleCheckoutCompleted($session) {
    error_log('Processing completed checkout session: ' . $session['id']);
    
    try {
        // Извлекаем информацию о сессии
        $session_id = $session['id'];
        $customer_email = $session['customer_details']['email'] ?? '';
        $customer_name = $session['customer_details']['name'] ?? '';
        $amount_total = $session['amount_total'] ?? 0;
        $currency = strtoupper($session['currency'] ?? 'UAH');
        $payment_intent = $session['payment_intent'] ?? '';
        
        // Получаем детали line items из сессии
        $line_items = [];
        try {
            $stripe_session = \Stripe\Checkout\Session::retrieve([
                'id' => $session_id,
                'expand' => ['line_items']
            ]);
            
            foreach ($stripe_session->line_items->data as $item) {
                $line_items[] = [
                    'description' => $item['description'],
                    'quantity' => $item['quantity'],
                    'amount_total' => $item['amount_total']
                ];
            }
        } catch (Exception $e) {
            error_log('Error retrieving line items: ' . $e->getMessage());
        }
        
        // Подготавливаем данные для отправки в Telegram
        $orderData = [
            'session_id' => $session_id,
            'payment_intent' => $payment_intent,
            'amount_total' => $amount_total,
            'currency' => $currency,
            'customer_email' => $customer_email,
            'customer_name' => $customer_name,
            'line_items' => $line_items,
            'webhook_time' => date('Y-m-d H:i:s'),
            'items' => [] // Это будет заполнено из sessionStorage на фронтенде
        ];
        
        error_log('Prepared order data from webhook: ' . json_encode($orderData, JSON_PRETTY_PRINT));
        
        // Опционально: можно сохранить данные в базу данных для последующего использования
        // или отправить дополнительное уведомление в Telegram
        
        // Сохраняем данные заказа в файл для возможного использования
        $order_file = 'orders/order_' . $session_id . '.json';
        if (!is_dir('orders')) {
            mkdir('orders', 0755, true);
        }
        file_put_contents($order_file, json_encode($orderData, JSON_PRETTY_PRINT));
        
        error_log('Order data saved to: ' . $order_file);
        
    } catch (Exception $e) {
        error_log('Error processing checkout completed: ' . $e->getMessage());
    }
}

// Функция обработки успешного платежа
function handlePaymentSucceeded($payment_intent) {
    error_log('Payment succeeded: ' . $payment_intent['id']);
    
    // Дополнительная обработка успешного платежа
    // Например, обновление статуса заказа, отправка email и т.д.
}

// Функция обработки неудачного платежа
function handlePaymentFailed($payment_intent) {
    error_log('Payment failed: ' . $payment_intent['id']);
    
    // Обработка неудачного платежа
    // Например, уведомление администратора, сохранение информации об ошибке
    
    $failure_reason = $payment_intent['last_payment_error']['message'] ?? 'Unknown error';
    error_log('Payment failure reason: ' . $failure_reason);
}
?>