// Global Cart System - cart.js
// Обновленная версия с интеграцией отправки заказов в Telegram

// Добавляем конфигурацию Stripe в начало
const STRIPE_CONFIG = {
    publishableKey: '',
    createCheckoutUrl: './stripe-checkout.php?action=create_checkout',
    successUrl: window.location.origin + '/success.html',
    cancelUrl: window.location.origin + '/index.html'
};

class GlobalCart {
    constructor() {
        this.storageKey = 'reputationforce_cart';
        this.cart = this.loadCartFromStorage();
        this.isCartOpen = false;
        this.init();
    }

    // Инициализация корзины
    init() {
        this.createCartElements();
        this.bindEvents();
        this.cleanupCart(); // Очистка корзины от проблемных записей
        this.updateCartUI();
        this.updateCartCount();
    }

    // Очистка корзины от товаров без uniqueKey
    cleanupCart() {
        let needsUpdate = false;
        
        // Добавляем uniqueKey для товаров, у которых его нет
        this.cart.forEach(item => {
            if (!item.uniqueKey) {
                item.uniqueKey = this.generateUniqueItemKey(item.id, item.name, item.productData);
                needsUpdate = true;
            }
        });
        
        if (needsUpdate) {
            this.saveCartToStorage();
        }
    }

    // Загрузка корзины из localStorage
    loadCartFromStorage() {
        try {
            const savedCart = localStorage.getItem(this.storageKey);
            return savedCart ? JSON.parse(savedCart) : [];
        } catch (error) {
            console.error('Error loading cart from storage:', error);
            return [];
        }
    }

    // Сохранение корзины в localStorage
    saveCartToStorage() {
        try {
            localStorage.setItem(this.storageKey, JSON.stringify(this.cart));
        } catch (error) {
            console.error('Error saving cart to storage:', error);
        }
    }

    // Создание элементов корзины (если их нет на странице)
    createCartElements() {
        // Создаем корзину только если её нет
        if (!document.getElementById('cartSidebar')) {
            this.createCartModal();
        }
        
        // Создаем контейнер для уведомлений только если его нет
        if (!document.getElementById('notificationContainer')) {
            this.createNotificationContainer();
        }
    }

    // Создание модального окна корзины
    createCartModal() {
        const cartHTML = `
            <!-- Cart Modal -->
            <div class="cart-sidebar" id="cartSidebar">
                <div class="cart-header">
                    <h3>Cart</h3>
                    <button class="cart-close" id="cartClose">&times;</button>
                </div>
                
                <div class="cart-content">
                    <div class="cart-items" id="cartItems">
                        <div class="empty-cart">
                            <p>Cart is empty.</p>
                        </div>
                    </div>
                </div>
                
                <div class="cart-footer" id="cartFooter" style="display: none;">
                    <div class="cart-total">
                        <span>Total</span>
                        <span>А$<span id="cartTotal">0</span></span>
                    </div>
                    <div class="cart-buttons">
                        <a href="./cart-page.html" class="view-cart-btn" id="viewCartBtn">View Cart</a>
                        <button class="checkout-btn" id="checkoutBtn">Check Out</button>
                    </div>
                </div>
            </div>

            <!-- Cart Overlay -->
            <div class="cart-overlay" id="cartOverlay"></div>
        `;
        
        document.body.insertAdjacentHTML('beforeend', cartHTML);
    }

    // Создание контейнера для уведомлений
    createNotificationContainer() {
        const notificationHTML = `
            <div class="notification-container" id="notificationContainer"></div>
        `;
        
        document.body.insertAdjacentHTML('beforeend', notificationHTML);
    }

    // Привязка событий
    bindEvents() {
        // События корзины
        const cartToggle = document.getElementById('cartToggle');
        const cartClose = document.getElementById('cartClose');
        const cartOverlay = document.getElementById('cartOverlay');
        const checkoutBtn = document.getElementById('checkoutBtn');
        const viewCartBtn = document.getElementById('viewCartBtn');
        
        if (cartToggle) {
            cartToggle.addEventListener('click', () => this.toggleCart());
        }
        
        if (cartClose) {
            cartClose.addEventListener('click', () => this.closeCart());
        }
        
        if (cartOverlay) {
            cartOverlay.addEventListener('click', () => this.closeCart());
        }
        
        if (checkoutBtn) {
            checkoutBtn.addEventListener('click', () => this.checkout());
        }
        
        if (viewCartBtn) {
            viewCartBtn.addEventListener('click', () => this.viewCart());
        }

        // События кнопок "Купить"
        this.bindBuyButtons();

        // Закрытие корзины по ESC
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && this.isCartOpen) {
                this.closeCart();
            }
        });

        // Привязка к мобильной навигации
        this.bindMobileNav();
    }

    // Привязка кнопок "Купить"
    bindBuyButtons() {
        const buyButtons = document.querySelectorAll('.buy-btn');
        buyButtons.forEach(button => {
            // Удаляем старые обработчики, чтобы избежать дублирования
            button.removeEventListener('click', this.handleBuyClick);
            button.addEventListener('click', (e) => this.handleBuyClick(e));
        });
    }

    // Привязка мобильной навигации
    bindMobileNav() {
        const navToggle = document.querySelector('.nav-toggle');
        const navMenu = document.querySelector('.nav-menu');
        
        if (navToggle && navMenu) {
            navToggle.addEventListener('click', function(e) {
                e.preventDefault();
                
                navMenu.classList.toggle('active');
                navToggle.classList.toggle('active');
                
                setTimeout(() => {
                    if (navMenu.classList.contains('active')) {
                        document.body.style.overflow = 'hidden';
                    } else {
                        document.body.style.overflow = '';
                    }
                }, 50);
            });
        }
        
        // Закрытие мобильного меню при клике на ссылки
        const navLinks = document.querySelectorAll('.nav-menu a');
        navLinks.forEach(link => {
            link.addEventListener('click', (e) => {
                if (navMenu && navMenu.classList.contains('active') && navToggle) {
                    navMenu.classList.remove('active');
                    navToggle.classList.remove('active');
                    setTimeout(() => {
                        document.body.style.overflow = '';
                    }, 300);
                }
            });
        });
        
        // Закрытие меню при клике вне его
        document.addEventListener('click', function(e) {
            if (navMenu && navToggle && navMenu.classList.contains('active') && 
                !navMenu.contains(e.target) && 
                !navToggle.contains(e.target)) {
                navMenu.classList.remove('active');
                navToggle.classList.remove('active');
                setTimeout(() => {
                    document.body.style.overflow = '';
                }, 300);
            }
        });
    }

    // Обработчик клика по кнопке "Купить"
    handleBuyClick = (e) => {
        const button = e.target;
        const id = button.getAttribute('data-id');
        const name = button.getAttribute('data-name');
        const price = button.getAttribute('data-price');
        
        if (id && name && price) {
            this.addToCart(id, name, price);
        }
    }

    // ИСПРАВЛЕННЫЙ МЕТОД addToCart
    addToCart(id, name, price, productData = null) {
        // ИСПРАВЛЕНИЕ: Преобразуем цену в число, заменяя запятую на точку
        let numericPrice;
        if (typeof price === 'string') {
            // Заменяем запятую на точку и преобразуем в число
            numericPrice = parseFloat(price.replace(',', '.'));
        } else {
            numericPrice = parseFloat(price);
        }
        
        // Проверяем, что цена корректно преобразована
        if (isNaN(numericPrice)) {
            console.error('Invalid price format:', price);
            this.showNotification('Invalid price format', 'error');
            return;
        }
        
        // Создаем уникальный ключ для товара на основе данных
        const uniqueKey = this.generateUniqueItemKey(id, name, productData);
        const existingItem = this.cart.find(item => item.uniqueKey === uniqueKey);
        
        if (existingItem) {
            existingItem.quantity += 1;
            this.showNotification(`Increased quantity of "${name}" in cart`, 'success');
        } else {
            // Формируем данные товара из переданных данных или sessionStorage
            let itemData = {
                id: id,
                name: name,
                price: numericPrice, // Используем преобразованную числовую цену
                quantity: 1,
                uniqueKey: uniqueKey,
                addedAt: new Date().toISOString()
            };

            // Если передан productData, используем его
            if (productData) {
                itemData.productData = productData;
            } else {
                // Пытаемся получить данные из sessionStorage для различных типов товаров
                itemData.productData = this.getProductDataFromStorage(id, name);
            }
            
            this.cart.push(itemData);
            this.showNotification(`"${name}" added to cart`, 'success');
        }
        
        this.saveCartToStorage();
        this.updateCartUI();
        this.updateCartCount();
        
        // Уведомляем страницу корзины об изменениях
        this.notifyCartPageUpdate();
    }

    // Генерация уникального ключа для товара
    generateUniqueItemKey(id, name, productData) {
        if (!productData) {
            return `${id}_${name}_default_${Date.now()}`;
        }
        
        // Для Google Reviews создаем ключ на основе всех важных данных
        if (name.includes('Google 5-Star Reviews')) {
            const keyParts = [
                id,
                name,
                productData.selectedOption || 'unknown',
                productData.googleMapsLink || '',
                productData.businessName || '',
                productData.reviewText || '',
                productData.reviewNumber || '',
                Date.now() // Добавляем временную метку для уникальности
            ];
            
            return keyParts.join('|').replace(/\s+/g, '_').toLowerCase();
        } else if (name.includes('Remove Negative Reviews')) {
            const keyParts = [
                id,
                name,
                productData.reviewLink || '',
                Date.now() // Добавляем временную метку для уникальности
            ];
            
            return keyParts.join('|').replace(/\s+/g, '_').toLowerCase();
        } else if (name.includes('1-Star Reviews For Competitors')) {
            const keyParts = [
                id,
                name,
                productData.selectedOption || 'unknown',
                productData.googleMapsLink || '',
                productData.reviewText || '',
                productData.reviewNumber || '',
                Date.now() // Добавляем временную метку для уникальности
            ];
            
            return keyParts.join('|').replace(/\s+/g, '_').toLowerCase();
        } else if (name.includes('Delete Google Business')) {
            const keyParts = [
                id,
                name,
                productData.businessLink || '',
                Date.now() // Добавляем временную метку для уникальности
            ];
            
            return keyParts.join('|').replace(/\s+/g, '_').toLowerCase();
        } else if (name.includes('Trustpilot 5-Star Reviews')) {
            const keyParts = [
                id,
                name,
                productData.selectedOption || 'unknown',
                productData.websiteAddress || '',
                productData.businessName || '',
                productData.reviewText || '',
                productData.reviewNumber || '',
                Date.now() // Добавляем временную метку для уникальности
            ];
            
            return keyParts.join('|').replace(/\s+/g, '_').toLowerCase();
        }
        
        // Для других товаров используем базовую логику
        return `${id}_${name}_${JSON.stringify(productData)}_${Date.now()}`;
    }

    // Получение данных товара из sessionStorage
    getProductDataFromStorage(id, name) {
        try {
            if (name.includes('Google 5-Star Reviews') || id === '1' || id === '6') {
                const formData = sessionStorage.getItem('googleReviewsFormData');
                if (formData) {
                    const data = JSON.parse(formData);
                    return {
                        googleMapsLink: data.googleMapsLink,
                        businessName: data.businessName,
                        reviewText: data.reviewText,
                        selectedOption: data.selectedOption
                    };
                }
            } else if (name.includes('Remove Negative Reviews') || id === '2') {
                const formData = sessionStorage.getItem('removeReviewsFormData');
                if (formData) {
                    const data = JSON.parse(formData);
                    return {
                        reviewLink: data.reviewLink,
                        serviceType: data.serviceType
                    };
                }
            } else if (name.includes('1-Star Reviews For Competitors') || id === '3' || id === '7') {
                const formData = sessionStorage.getItem('competitorReviewsFormData');
                if (formData) {
                    const data = JSON.parse(formData);
                    return {
                        googleMapsLink: data.googleMapsLink,
                        reviewText: data.reviewText,
                        selectedOption: data.selectedOption,
                        serviceType: data.serviceType
                    };
                }
            } else if (name.includes('Delete Google Business') || id === '4') {
                const formData = sessionStorage.getItem('deleteBusinessFormData');
                if (formData) {
                    const data = JSON.parse(formData);
                    return {
                        businessLink: data.businessLink,
                        serviceType: data.serviceType
                    };
                }
            } else if (name.includes('Trustpilot 5-Star Reviews') || id === '5' || id === '8') {
                const formData = sessionStorage.getItem('trustpilotReviewsFormData');
                if (formData) {
                    const data = JSON.parse(formData);
                    return {
                        websiteAddress: data.websiteAddress,
                        businessName: data.businessName,
                        reviewText: data.reviewText,
                        selectedOption: data.selectedOption,
                        serviceType: data.serviceType
                    };
                }
            }
            
            return this.getDefaultDataForProduct(id, name);
        } catch (error) {
            console.error('Error getting product data from storage:', error);
            return this.getDefaultDataForProduct(id, name);
        }
    }

    // Данные по умолчанию для товаров
    getDefaultDataForProduct(id, name) {
        if (name.includes('Google 5-Star Reviews') || id === '1' || id === '6') {
            return {
                googleMapsLink: '',
                businessName: 'Your Business Name',
                reviewText: 'Please provide your review text...',
                selectedOption: 'you-write'
            };
        } else if (name.includes('Remove Negative Reviews') || id === '2') {
            return {
                reviewLink: '',
                serviceType: 'remove-negative-reviews'
            };
        } else if (name.includes('1-Star Reviews For Competitors') || id === '3' || id === '7') {
            return {
                googleMapsLink: '',
                reviewText: 'Please provide your review text...',
                selectedOption: 'you-write',
                serviceType: 'competitor-1-star-reviews'
            };
        } else if (name.includes('Delete Google Business') || id === '4') {
            return {
                businessLink: '',
                serviceType: 'delete-google-business'
            };
        } else if (name.includes('Trustpilot 5-Star Reviews') || id === '5' || id === '8') {
            return {
                websiteAddress: '',
                businessName: 'Your Business Name',
                reviewText: 'Please provide your review text...',
                selectedOption: 'you-write',
                serviceType: 'trustpilot-5-star-reviews'
            };
        }
        
        return {
            note: 'Please provide the necessary details for this service'
        };
    }

    // Удаление товара из корзины (обновленная версия)
    removeFromCart(uniqueKey) {
        console.log('Removing item with uniqueKey:', uniqueKey);
        console.log('Current cart before removal:', this.cart);
        
        // Сначала пробуем найти по uniqueKey
        let itemIndex = this.cart.findIndex(item => item.uniqueKey === uniqueKey);
        
        // Если не найден по uniqueKey, пробуем найти по id (fallback)
        if (itemIndex === -1) {
            console.log('Item not found by uniqueKey, trying by id...');
            itemIndex = this.cart.findIndex(item => item.id === uniqueKey);
        }
        
        // Если еще не найден, пробуем найти по частичному совпадению uniqueKey
        if (itemIndex === -1) {
            console.log('Item not found by id, trying partial uniqueKey match...');
            itemIndex = this.cart.findIndex(item => 
                item.uniqueKey && item.uniqueKey.includes(uniqueKey)
            );
        }
        
        if (itemIndex > -1) {
            const item = this.cart[itemIndex];
            console.log('Found item to remove:', item);
            
            // Показываем быстрое уведомление для удаления
            this.showRemovalNotification(`"${item.name}" removed from cart`);
            
            this.cart.splice(itemIndex, 1);
            this.saveCartToStorage();
            this.updateCartUI();
            this.updateCartCount();
            
            // Уведомляем страницу корзины об изменениях
            this.notifyCartPageUpdate();
            
            console.log('Item removed successfully. New cart:', this.cart);
        } else {
            console.log('Item not found for removal with key:', uniqueKey);
            console.log('Available items:', this.cart.map(item => ({
                id: item.id,
                uniqueKey: item.uniqueKey,
                name: item.name
            })));
        }
    }

    // Обновление количества товара
    updateQuantity(uniqueKey, change) {
        const item = this.cart.find(item => item.uniqueKey === uniqueKey);
        if (item) {
            item.quantity += change;
            if (item.quantity <= 0) {
                this.removeFromCart(uniqueKey);
            } else {
                this.saveCartToStorage();
                this.updateCartUI();
                this.updateCartCount();
                
                // Уведомляем страницу корзины об изменениях
                this.notifyCartPageUpdate();
            }
        }
    }

    // Форматирование данных товара для отображения
    formatProductDataForDisplay(item) {
        if (!item.productData) return '';
        
        if (item.name.includes('Google 5-Star Reviews')) {
            const data = item.productData;
            
            if (data.selectedOption === 'you-write') {
                return `Google Maps: ${data.googleMapsLink || 'Not provided'}
Business: ${data.businessName || 'Not provided'}
Text: ${data.reviewText || 'Not provided'}`;
            } else if (data.selectedOption === 'we-write') {
                return `Google Maps: ${data.googleMapsLink || 'Not provided'}
Business: ${data.businessName || 'Not provided'}`;
            }
        } else if (item.name.includes('Remove Negative Reviews')) {
            const data = item.productData;
            return `Review Link: ${data.reviewLink || 'Not provided'}`;
        } else if (item.name.includes('1-Star Reviews For Competitors')) {
            const data = item.productData;
            
            if (data.selectedOption === 'you-write') {
                return `Competitor Google Maps: ${data.googleMapsLink || 'Not provided'}
Review Text: ${data.reviewText || 'Not provided'}`;
            } else if (data.selectedOption === 'we-write') {
                return `Competitor Google Maps: ${data.googleMapsLink || 'Not provided'}
Our experts will write the negative review`;
            }
        } else if (item.name.includes('Delete Google Business')) {
            const data = item.productData;
            return `Business Link: ${data.businessLink || 'Not provided'}`;
        } else if (item.name.includes('Trustpilot 5-Star Reviews')) {
            const data = item.productData;
            
            if (data.selectedOption === 'you-write') {
                return `Website: ${data.websiteAddress || 'Not provided'}
Business: ${data.businessName || 'Not provided'}
Text: ${data.reviewText || 'Not provided'}`;
            } else if (data.selectedOption === 'we-write') {
                return `Website: ${data.websiteAddress || 'Not provided'}
Business: ${data.businessName || 'Not provided'}`;
            }
        }
        
        // Для других типов товаров
        if (item.productData.note) {
            return item.productData.note;
        }
        
        return 'Product details will be provided during checkout';
    }

    // Обновление интерфейса корзины
    updateCartUI() {
        const cartItems = document.getElementById('cartItems');
        const cartTotal = document.getElementById('cartTotal');
        const cartFooter = document.getElementById('cartFooter');
        
        if (!cartItems || !cartTotal) return;
        
        if (this.cart.length === 0) {
            cartItems.innerHTML = '<div class="empty-cart"><p>Cart is empty.</p></div>';
            cartTotal.textContent = '0';
            if (cartFooter) cartFooter.style.display = 'none';
            return;
        }
        
        if (cartFooter) cartFooter.style.display = 'block';
        
        let html = '';
        let total = 0;
        
        this.cart.forEach(item => {
            const itemTotal = item.price * item.quantity;
            total += itemTotal;
            
            // Определяем картинку и название для товара
            let displayName = item.name;
            let iconHtml = '';
            
            // Маппинг товаров к картинкам
            const serviceImages = {
                '1': './assets/images/1.1.webp', // Google 5-Star Reviews - YOU write
                '2': './assets/images/1.2.png', // Remove Negative Reviews
                '3': './assets/images/1.3.webp', // 1-Star Reviews For Competitors - YOU write
                '4': './assets/images/1.4.png', // Delete Google Business
                '5': './assets/images/1.5.webp', // Trustpilot 5-Star Reviews - YOU write
                '6': './assets/images/1.1.webp', // Google 5-Star Reviews - WE write
                '7': './assets/images/1.3.webp', // 1-Star Reviews For Competitors - WE write
                '8': './assets/images/1.5.webp'  // Trustpilot 5-Star Reviews - WE write
            };
            
            if (serviceImages[item.id]) {
                iconHtml = `<div class="cart-item-icon">
                    <img src="${serviceImages[item.id]}" alt="${item.name}">
                </div>`;
            } else {
                // Иконка по умолчанию для Google Reviews
                iconHtml = `<div class="cart-item-icon google-icon">G</div>`;
            }
            
            // Форматируем данные товара для отображения
            const productDataText = this.formatProductDataForDisplay(item);
            
            // Создаем HTML для товара
            html += `
                <div class="cart-item" data-unique-key="${item.uniqueKey}">
                    <div class="cart-item-header">
                        ${iconHtml}
                        <div class="cart-item-info">
                            <div class="cart-item-name">${displayName}</div>
                            <div class="cart-item-price">${item.quantity} x А${item.price.toLocaleString()}</div>
                        </div>
                    </div>
                    <button class="remove-item" onclick="window.globalCart.removeFromCart('${item.uniqueKey}')">×</button>
                    
                    ${productDataText ? `
                        <div class="cart-text-section">
                            <span class="cart-text-label">Details:</span>
                            <div class="cart-text-display">${productDataText}</div>
                        </div>
                    ` : ''}
                </div>
            `;
        });
        
        cartItems.innerHTML = html;
        cartTotal.textContent = total.toLocaleString();
    }

    // Обновление счетчика товаров в корзине
    updateCartCount() {
        const cartCount = document.getElementById('cartCount');
        if (!cartCount) return;
        
        const totalItems = this.cart.reduce((sum, item) => sum + item.quantity, 0);
        
        cartCount.textContent = totalItems;
        
        if (totalItems > 0) {
            cartCount.classList.add('show');
        } else {
            cartCount.classList.remove('show');
        }
    }

    // Открытие корзины
    openCart() {
        const cartSidebar = document.getElementById('cartSidebar');
        const cartOverlay = document.getElementById('cartOverlay');
        
        if (!cartSidebar || !cartOverlay) return;
        
        this.isCartOpen = true;
        cartSidebar.classList.add('open');
        cartOverlay.classList.add('active');
    }

    // Переключение состояния корзины
    toggleCart() {
        if (this.isCartOpen) {
            this.closeCart();
        } else {
            this.openCart();
        }
    }

    // Закрытие корзины
    closeCart() {
        const cartSidebar = document.getElementById('cartSidebar');
        const cartOverlay = document.getElementById('cartOverlay');
        
        this.isCartOpen = false;
        if (cartSidebar) cartSidebar.classList.remove('open');
        if (cartOverlay) cartOverlay.classList.remove('active');
        document.body.style.overflow = '';
    }

    // Просмотр корзины (та же функция что и открытие)
    viewCart() {
        // Можно добавить дополнительную логику для просмотра корзины
        console.log('View Cart clicked');
        // Пока что просто логируем, так как корзина уже открыта
    }

    // Очистка корзины
    clearCart() {
        this.cart = [];
        this.saveCartToStorage();
        this.updateCartUI();
        this.updateCartCount();
        this.showNotification('Cart cleared', 'info');
        
        // Уведомляем страницу корзины об изменениях
        this.notifyCartPageUpdate();
    }

    // Уведомление страницы корзины об изменениях
    notifyCartPageUpdate() {
        // Отправляем custom event для обновления страницы корзины
        window.dispatchEvent(new CustomEvent('cartUpdated', {
            detail: {
                cart: this.cart,
                total: this.getTotalAmount()
            }
        }));

        // Также сохраняем в localStorage для случаев перезагрузки страницы
        try {
            localStorage.setItem('cart_last_updated', Date.now().toString());
        } catch (error) {
            console.error('Error saving cart update timestamp:', error);
        }
    }

    // Получение данных корзины для оплаты
    getCartData() {
        const total = this.cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
        
        return {
            items: this.cart.map(item => ({
                id: item.id,
                name: item.name,
                price: item.price,
                quantity: item.quantity,
                productData: item.productData || {}, // Данные товара из формы
                total: item.price * item.quantity
            })),
            summary: {
                totalItems: this.cart.reduce((sum, item) => sum + item.quantity, 0),
                totalAmount: total,
                currency: 'AUD'
            },
            timestamp: new Date().toISOString()
        };
    }

    // ОБНОВЛЕННЫЙ МЕТОД CHECKOUT С УЛУЧШЕННОЙ ОБРАБОТКОЙ
    async checkout() {
        console.log('💳 Начинаем Stripe checkout...');
        
        if (this.cart.length === 0) {
            this.showNotification('Cart is empty', 'error');
            return;
        }
        
        // Проверяем, что все товары имеют необходимые данные
        const itemsWithMissingData = this.validateCartItems();
        if (itemsWithMissingData.length > 0) {
            this.showNotification('Some items are missing required information. Please check your cart.', 'error');
            return;
        }
        
        this.showNotification('Preparing payment...', 'info');
        
        try {
            // Вычисляем общую сумму корзины
            const totalAmount = this.cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
            
            // Сохраняем полную корзину перед оплатой - ВАЖНО для отправки в Telegram
            const fullCartData = this.cart.map(item => ({
                id: item.id,
                name: item.name,
                price: item.price,
                quantity: item.quantity,
                productData: item.productData || {},
                uniqueKey: item.uniqueKey,
                addedAt: item.addedAt
            }));
            
            // Сохраняем данные корзины для использования на странице успеха
            sessionStorage.setItem('pre_checkout_cart', JSON.stringify(fullCartData));
            sessionStorage.setItem('checkout_metadata', JSON.stringify({
                totalAmount: totalAmount,
                itemCount: this.cart.length,
                checkoutTime: new Date().toISOString()
            }));
            
            console.log('💾 Saved cart data for order processing:', fullCartData);
            
            // Подготавливаем данные для отправки на сервер
            const checkoutData = {
                items: this.cart.map(item => ({
                    id: item.id,
                    name: item.name,
                    price: item.price, // Цена в долларах
                    quantity: item.quantity,
                    productData: item.productData || {}
                })),
                total_amount: totalAmount,
                currency: 'AUD',
                success_url: STRIPE_CONFIG.successUrl,
                cancel_url: STRIPE_CONFIG.cancelUrl
            };
            
            console.log('📤 Отправляем данные корзины на Stripe:', checkoutData);
            
            // Отправляем запрос на наш PHP скрипт
            const response = await fetch(STRIPE_CONFIG.createCheckoutUrl, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(checkoutData)
            });
            
            if (!response.ok) {
                throw new Error(`HTTP ${response.status}: ${response.statusText}`);
            }
            
            const result = await response.json();
            console.log('📥 Получен ответ от Stripe сервера:', result);
            
            if (!result.success) {
                throw new Error(result.error || 'Ошибка создания платежа');
            }
            
            // Сохраняем ID сессии для отслеживания
            sessionStorage.setItem('stripe_session_id', result.session_id);
            sessionStorage.setItem('checkout_timestamp', Date.now().toString());
            
            this.showNotification('Redirecting to payment...', 'success');
            
            // Перенаправляем на страницу оплаты Stripe
            setTimeout(() => {
                console.log('🔄 Перенаправляем на Stripe checkout:', result.checkout_url);
                window.location.href = result.checkout_url;
            }, 1000);
            
        } catch (error) {
            console.error('❌ Ошибка checkout:', error);
            this.showNotification('Payment error: ' + error.message, 'error');
            
            // Логируем детали ошибки для отладки
            console.error('Checkout error details:', {
                message: error.message,
                stack: error.stack,
                cartData: this.cart
            });
        }
    }

    // Валидация товаров в корзине
    validateCartItems() {
        return this.cart.filter(item => {
            if (item.name.includes('Google 5-Star Reviews')) {
                const data = item.productData;
                if (!data || !data.googleMapsLink || !data.businessName) {
                    return true;
                }
                // For "you-write" option, review text is required
                if (data.selectedOption === 'you-write' && !data.reviewText) {
                    return true;
                }
                return false;
            } else if (item.name.includes('Remove Negative Reviews')) {
                const data = item.productData;
                if (!data || !data.reviewLink) {
                    return true;
                }
                return false;
            } else if (item.name.includes('1-Star Reviews For Competitors')) {
                const data = item.productData;
                if (!data || !data.googleMapsLink) {
                    return true;
                }
                // For "you-write" option, review text is required
                if (data.selectedOption === 'you-write' && !data.reviewText) {
                    return true;
                }
                return false;
            } else if (item.name.includes('Delete Google Business')) {
                const data = item.productData;
                if (!data || !data.businessLink) {
                    return true;
                }
                return false;
            } else if (item.name.includes('Trustpilot 5-Star Reviews')) {
                const data = item.productData;
                if (!data || !data.websiteAddress || !data.businessName) {
                    return true;
                }
                // For "you-write" option, review text is required
                if (data.selectedOption === 'you-write' && !data.reviewText) {
                    return true;
                }
                return false;
            }
            return false; // Для других товаров пока не проверяем
        });
    }

    // Система уведомлений (исправленная версия)
    showNotification(message, type = 'success') {
        // Если это сообщение об удалении, используем специальную функцию
        if (message.includes('removed from cart')) {
            this.showRemovalNotification(message);
            return;
        }
        
        const container = document.getElementById('notificationContainer');
        if (!container) return;
        
        const notification = document.createElement('div');
        
        // Создаем уникальный ID для уведомления
        const notificationId = 'notification_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
        notification.id = notificationId;
        
        notification.className = `notification ${type}`;
        notification.innerHTML = `<div>${message}</div>`;
        
        container.appendChild(notification);
        
        // Определяем время отображения в зависимости от типа
        let duration;
        if (type === 'error') {
            duration = 2800;
        } else {
            duration = 2000; // Быстрее для остальных уведомлений
        }
        
        // Анимация появления
        requestAnimationFrame(() => {
            notification.classList.add('show');
        });
        
        // Создаем таймер для автоудаления - немного раньше завершения анимации
        const hideTimer = setTimeout(() => {
            this.hideNotificationElement(notification);
        }, duration - 100); // Убираем на 100ms раньше
        
        // Сохраняем таймер в элементе для возможности его отмены
        notification.hideTimer = hideTimer;
        
        // Добавляем обработчик завершения анимации прогресс-бара
        notification.addEventListener('animationend', (e) => {
            // Проверяем, что это именно анимация прогресс-бара
            if (e.animationName === 'notificationProgressNormal') {
                clearTimeout(hideTimer);
                this.hideNotificationElement(notification);
            }
        });
        
        // Добавляем возможность закрытия по клику
        notification.addEventListener('click', () => {
            clearTimeout(hideTimer);
            this.hideNotificationElement(notification);
        });
    }

    // Специальная функция для уведомлений об удалении
    showRemovalNotification(message) {
        const container = document.getElementById('notificationContainer');
        if (!container) return;
        
        const notification = document.createElement('div');
        
        // Создаем уникальный ID для уведомления
        const notificationId = 'notification_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
        notification.id = notificationId;
        
        notification.className = 'notification info remove-notification';
        notification.setAttribute('data-type', 'remove');
        notification.innerHTML = `<div>${message}</div>`;
        
        container.appendChild(notification);
        
        // Быстрое время отображения для удаления
        const duration = 1000; // Еще быстрее
        
        // Анимация появления
        requestAnimationFrame(() => {
            notification.classList.add('show');
        });
        
        // Создаем таймер для автоудаления - убираем раньше
        const hideTimer = setTimeout(() => {
            this.hideNotificationElement(notification);
        }, duration - 50); // Убираем на 50ms раньше
        
        // Сохраняем таймер в элементе
        notification.hideTimer = hideTimer;
        
        // Добавляем обработчик завершения анимации прогресс-бара
        notification.addEventListener('animationend', (e) => {
            if (e.animationName === 'notificationProgressFast') {
                clearTimeout(hideTimer);
                this.hideNotificationElement(notification);
            }
        });
        
        // Добавляем возможность закрытия по клику
        notification.addEventListener('click', () => {
            clearTimeout(hideTimer);
            this.hideNotificationElement(notification);
        });
    }

    // Функция скрытия элемента уведомления
    hideNotificationElement(notificationElement) {
        const container = document.getElementById('notificationContainer');
        if (!notificationElement || !container || !container.contains(notificationElement)) {
            return;
        }
        
        // Очищаем таймер если он есть
        if (notificationElement.hideTimer) {
            clearTimeout(notificationElement.hideTimer);
        }
        
        // Немедленно добавляем класс для скрытия
        notificationElement.classList.remove('show');
        notificationElement.classList.add('hiding');
        
        // Удаляем элемент быстро
        setTimeout(() => {
            if (container.contains(notificationElement)) {
                container.removeChild(notificationElement);
            }
        }, 200); // Очень быстрое удаление
    }

    // Получение количества товаров в корзине
    getItemCount() {
        return this.cart.reduce((sum, item) => sum + item.quantity, 0);
    }

    // Получение общей суммы корзины
    getTotalAmount() {
        return this.cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
    }

    // Проверка наличия товара в корзине (по уникальному ключу)
    hasItem(uniqueKey) {
        return this.cart.some(item => item.uniqueKey === uniqueKey);
    }

    // Получение товара по уникальному ключу
    getItem(uniqueKey) {
        return this.cart.find(item => item.uniqueKey === uniqueKey);
    }

    // Проверка наличия товара в корзине по ID (для обратной совместимости)
    hasItemById(id) {
        return this.cart.some(item => item.id === id);
    }

    // Получение товара по ID (для обратной совместимости)
    getItemById(id) {
        return this.cart.find(item => item.id === id);
    }

    // Методы для отладки
    debugCart() {
        console.log('=== DEBUG CART ===');
        console.log('Total items:', this.cart.length);
        console.log('Cart contents:', this.cart);
        
        const total = this.cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
        console.log('Total amount:', total, 'AUD');
        
        this.cart.forEach((item, index) => {
            console.log(`Item ${index + 1}:`, {
                name: item.name,
                price: item.price,
                quantity: item.quantity,
                total: item.price * item.quantity,
                hasProductData: !!item.productData
            });
        });
        console.log('=================');
    }
}

// Инициализация глобальной корзины
let globalCart;

// Инициализация после загрузки DOM
document.addEventListener('DOMContentLoaded', function() {
    globalCart = new GlobalCart();
    
    // Экспортируем в глобальную область видимости для использования в HTML
    window.globalCart = globalCart;
    
    // Добавляем эффект скролла для заголовка
    const header = document.querySelector('.header');
    if (header) {
        window.addEventListener('scroll', function() {
            if (window.scrollY > 100) {
                header.classList.add('scrolled');
            } else {
                header.classList.remove('scrolled');
            }
        });
    }

    // Добавляем отладочную информацию для разработки
    console.log('🛒 Global cart initialized with', globalCart.cart.length, 'items');
    globalCart.cart.forEach((item, index) => {
        console.log(`Item ${index}:`, {
            id: item.id,
            name: item.name,
            uniqueKey: item.uniqueKey,
            hasUniqueKey: !!item.uniqueKey
        });
    });
});

// Функция для показа уведомлений (глобальная)
function showNotification(message, type = 'success') {
    if (window.globalCart) {
        window.globalCart.showNotification(message, type);
    }
}

// Функция для тестирования checkout
function testCheckout() {
    console.log('Тестируем checkout...');
    if (window.globalCart) {
        window.globalCart.debugCart();
        window.globalCart.checkout();
    } else {
        console.error('globalCart не найден');
    }
}

// Экспорт для использования в модулях
if (typeof module !== 'undefined' && module.exports) {
    module.exports = GlobalCart;
}