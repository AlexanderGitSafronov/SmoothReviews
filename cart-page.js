// Cart Page JavaScript - cart-page.js
// Detailed cart view with expandable details and real-time updates

let lastCartUpdate = 0;

document.addEventListener('DOMContentLoaded', function() {
    updateCartPageUI();
    bindCartPageEvents();
    startCartUpdateListener();
});

function startCartUpdateListener() {
    // Слушаем события обновления корзины
    window.addEventListener('cartUpdated', function(event) {
        console.log('Cart updated event received');
        updateCartPageUI();
    });

    // Проверяем изменения каждые 500ms для подстраховки
    setInterval(checkForCartUpdates, 500);

    // Проверяем при фокусе на страницу
    window.addEventListener('focus', function() {
        checkForCartUpdates();
    });

    // Проверяем при видимости страницы
    document.addEventListener('visibilitychange', function() {
        if (!document.hidden) {
            checkForCartUpdates();
        }
    });
}

function checkForCartUpdates() {
    try {
        const cartUpdateTime = localStorage.getItem('cart_last_updated');
        if (cartUpdateTime && parseInt(cartUpdateTime) > lastCartUpdate) {
            lastCartUpdate = parseInt(cartUpdateTime);
            updateCartPageUI();
        }
    } catch (error) {
        console.error('Error checking cart updates:', error);
    }
}

function updateCartPageUI() {
    if (!window.globalCart) {
        console.error('Global cart not available');
        return;
    }

    const cart = window.globalCart.cart;
    const cartPageContent = document.getElementById('cartPageContent');
    const cartPageFooter = document.getElementById('cartPageFooter');
    const cartPageEmpty = document.getElementById('cartPageEmpty');
    const cartHeaderTitle = document.getElementById('cartHeaderTitle');
    const cartPageTotal = document.getElementById('cartPageTotal');

    console.log('Updating cart page UI, items:', cart.length);

    if (cart.length === 0) {
        // Show empty cart
        if (cartPageContent) cartPageContent.style.display = 'none';
        if (cartPageFooter) cartPageFooter.style.display = 'none';
        if (cartPageEmpty) cartPageEmpty.style.display = 'block';
        return;
    }

    // Hide empty cart, show content
    if (cartPageEmpty) cartPageEmpty.style.display = 'none';
    if (cartPageContent) cartPageContent.style.display = 'block';
    if (cartPageFooter) cartPageFooter.style.display = 'block';

    // Calculate total
    const total = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
    
    // Update header and footer totals
    if (cartHeaderTitle) cartHeaderTitle.textContent = `Your cart total is А$${total.toLocaleString()}`;
    if (cartPageTotal) cartPageTotal.textContent = `А$${total.toLocaleString()}`;

    // Generate cart items HTML only if cartPageContent exists
    if (!cartPageContent) return;
    
    let html = '';
    
    cart.forEach((item, index) => {
        const itemTotal = item.price * item.quantity;
        
        // Determine icon - расширенный маппинг с новыми товарами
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
        
        let iconHtml = '';
        if (serviceImages[item.id]) {
            iconHtml = `<img src="${serviceImages[item.id]}" alt="${item.name}">`;
        } else {
            iconHtml = `<div class="google-icon">G</div>`;
        }

        // Format detailed product data for "Show details"
        const detailsContent = formatDetailedProductData(item);
        
        html += `
            <div class="cart-page-item" data-unique-key="${item.uniqueKey || item.id}" data-index="${index}">
                <div class="cart-page-item-header">
                    <div class="cart-page-item-icon ${!serviceImages[item.id] ? 'google-icon' : ''}">
                        ${iconHtml}
                    </div>
                    <div class="cart-page-item-info">
                        <div class="cart-page-item-title">${item.name}</div>
                        <div class="cart-page-item-details">
                            <div class="cart-page-item-quantity">${item.quantity} x А$${item.price.toLocaleString()}</div>
                            <div class="cart-page-item-price">А$${itemTotal.toLocaleString()}</div>
                        </div>
                        <div class="cart-page-item-actions">
                            ${detailsContent ? `<button class="cart-page-show-details" data-index="${index}">Show details</button>` : ''}
                            <button class="cart-page-remove" data-unique-key="${item.uniqueKey || item.id}">Remove</button>
                        </div>
                    </div>
                </div>
                ${detailsContent ? `
                    <div class="cart-page-item-details-content" data-index="${index}">
                        <span class="cart-page-text-label">Details:</span>
                        <div class="cart-page-text-content">${detailsContent}</div>
                    </div>
                ` : ''}
            </div>
        `;
    });
    
    cartPageContent.innerHTML = html;
    
    // Update timestamp
    lastCartUpdate = Date.now();
}

function formatDetailedProductData(item) {
    if (!item.productData) return '';
    
    if (item.name.includes('Google 5-Star Reviews')) {
        const data = item.productData;
        
        if (data.selectedOption === 'you-write') {
            return `<strong>Google Maps:</strong> ${data.googleMapsLink || 'Not provided'}
<strong>Business:</strong> ${data.businessName || 'Not provided'}
<strong>Review Text:</strong> ${data.reviewText || 'Not provided'}`;
        } else if (data.selectedOption === 'we-write') {
            const reviewNumber = data.reviewNumber ? ` #${data.reviewNumber}` : '';
            return `<strong>Google Maps:</strong> ${data.googleMapsLink || 'Not provided'}
<strong>Business:</strong> ${data.businessName || 'Not provided'}
<strong>Service:</strong> Professional review${reviewNumber} will be written by our experts`;
        }
    } else if (item.name.includes('Remove Negative Reviews')) {
        const data = item.productData;
        return `<strong>Review Link:</strong> ${data.reviewLink || 'Not provided'}
<strong>Service:</strong> We will remove the negative review from this link`;
    } else if (item.name.includes('1-Star Reviews For Competitors')) {
        const data = item.productData;
        
        if (data.selectedOption === 'you-write') {
            return `<strong>Competitor Google Maps:</strong> ${data.googleMapsLink || 'Not provided'}
<strong>Review Text:</strong> ${data.reviewText || 'Not provided'}
<strong>Service:</strong> Negative review for competitor`;
        } else if (data.selectedOption === 'we-write') {
            const reviewNumber = data.reviewNumber ? ` #${data.reviewNumber}` : '';
            return `<strong>Competitor Google Maps:</strong> ${data.googleMapsLink || 'Not provided'}
<strong>Service:</strong> Professional negative review${reviewNumber} will be written by our experts for competitor`;
        }
    } else if (item.name.includes('Delete Google Business')) {
        const data = item.productData;
        return `<strong>Business Link:</strong> ${data.businessLink || 'Not provided'}
<strong>Service:</strong> We will delete the Google Business listing from this link`;
    } else if (item.name.includes('Trustpilot 5-Star Reviews')) {
        const data = item.productData;
        
        if (data.selectedOption === 'you-write') {
            return `<strong>Website:</strong> ${data.websiteAddress || 'Not provided'}
<strong>Business:</strong> ${data.businessName || 'Not provided'}
<strong>Review Text:</strong> ${data.reviewText || 'Not provided'}`;
        } else if (data.selectedOption === 'we-write') {
            const reviewNumber = data.reviewNumber ? ` #${data.reviewNumber}` : '';
            return `<strong>Website:</strong> ${data.websiteAddress || 'Not provided'}
<strong>Business:</strong> ${data.businessName || 'Not provided'}
<strong>Service:</strong> Professional Trustpilot review${reviewNumber} will be written by our experts`;
        }
    }
    
    // For other product types
    if (item.productData.note) {
        return item.productData.note;
    }
    
    return 'Product details will be provided during checkout';
}

function bindCartPageEvents() {
    const cartPageContent = document.getElementById('cartPageContent');
    const cartPageCheckout = document.getElementById('cartPageCheckout');
    const cartPageCheckoutLarge = document.getElementById('cartPageCheckoutLarge');
    
    // Checkout buttons
    if (cartPageCheckout) {
        cartPageCheckout.addEventListener('click', handleCheckout);
    }
    
    if (cartPageCheckoutLarge) {
        cartPageCheckoutLarge.addEventListener('click', handleCheckout);
    }
    
    // Event delegation for dynamic content
    if (cartPageContent) {
        cartPageContent.addEventListener('click', function(e) {
            // Show/hide details
            if (e.target.classList.contains('cart-page-show-details')) {
                const index = e.target.getAttribute('data-index');
                const detailsContent = document.querySelector(`[data-index="${index}"].cart-page-item-details-content`);
                const button = e.target;
                
                if (detailsContent.classList.contains('expanded')) {
                    detailsContent.classList.remove('expanded');
                    button.classList.remove('expanded');
                } else {
                    detailsContent.classList.add('expanded');
                    button.classList.add('expanded');
                }
            }
            
            // Remove item
            if (e.target.classList.contains('cart-page-remove')) {
                const uniqueKey = e.target.getAttribute('data-unique-key');
                console.log('Removing item with uniqueKey:', uniqueKey);
                
                if (window.globalCart && uniqueKey) {
                    // Показываем анимацию удаления
                    const cartItem = e.target.closest('.cart-page-item');
                    if (cartItem) {
                        cartItem.style.transition = 'all 0.3s ease';
                        cartItem.style.transform = 'translateX(-100%)';
                        cartItem.style.opacity = '0';
                    }
                    
                    // Удаляем через небольшую задержку для анимации
                    setTimeout(() => {
                        window.globalCart.removeFromCart(uniqueKey);
                    }, 300);
                } else {
                    console.error('Global cart not available or uniqueKey missing');
                }
            }
        });
    }
}

function handleCheckout() {
    if (window.globalCart) {
        window.globalCart.checkout();
    } else {
        alert('Cart system not available');
    }
}