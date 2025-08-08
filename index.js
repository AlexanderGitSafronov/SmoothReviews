// Main page scripts - index.js
// Этот файл содержит скрипты специфичные для главной страницы

document.addEventListener('DOMContentLoaded', function() {
    
    // Enhanced Mobile Menu Animation
    const navToggle = document.querySelector('.nav-toggle');
    const navMenu = document.querySelector('.nav-menu');
    
    // Создаем дополнительные элементы для анимации если нужно
    if (navToggle && navMenu) {
        // Добавляем дополнительную логику для плавности
        navToggle.addEventListener('mouseenter', function() {
            if (!navMenu.classList.contains('active')) {
                this.style.transform = 'scale(1.1)';
            }
        });
        
        navToggle.addEventListener('mouseleave', function() {
            if (!navMenu.classList.contains('active')) {
                this.style.transform = 'scale(1)';
            }
        });
        
        // Добавляем ripple эффект для мобильных ссылок
        const mobileLinks = navMenu.querySelectorAll('a');
        mobileLinks.forEach(link => {
            link.addEventListener('click', function(e) {
                // Создаем ripple эффект
                const ripple = document.createElement('span');
                const rect = this.getBoundingClientRect();
                const size = Math.max(rect.width, rect.height);
                const x = e.clientX - rect.left - size / 2;
                const y = e.clientY - rect.top - size / 2;
                
                ripple.style.width = ripple.style.height = size + 'px';
                ripple.style.left = x + 'px';
                ripple.style.top = y + 'px';
                ripple.classList.add('ripple');
                
                this.appendChild(ripple);
                
                setTimeout(() => {
                    ripple.remove();
                }, 600);
            });
        });
    }
    
    // FAQ Toggle Functionality
    const faqItems = document.querySelectorAll('.faq-item');
    
    faqItems.forEach((item, index) => {
        // Добавляем уникальный идентификатор для каждого элемента
        item.setAttribute('data-faq-index', index);
        
        item.addEventListener('click', function(e) {
            e.preventDefault();
            e.stopPropagation();
            
            const toggle = this.querySelector('.faq-toggle');
            const isActive = this.classList.contains('active');
            const currentIndex = this.getAttribute('data-faq-index');
            
            // Закрываем все остальные элементы
            faqItems.forEach((otherItem, otherIndex) => {
                if (otherIndex !== index) {
                    otherItem.classList.remove('active');
                    otherItem.querySelector('.faq-toggle').textContent = '+';
                }
            });
            
            // Toggle current item only
            if (!isActive) {
                this.classList.add('active');
                toggle.textContent = '−';
            } else {
                this.classList.remove('active');
                toggle.textContent = '+';
            }
        });
    });

    // Smooth scrolling for anchor links
    const links = document.querySelectorAll('a[href^="#"]');
    
    links.forEach(link => {
        link.addEventListener('click', function(e) {
            e.preventDefault();
            
            const targetId = this.getAttribute('href');
            const targetSection = document.querySelector(targetId);
            
            if (targetSection) {
                targetSection.scrollIntoView({
                    behavior: 'smooth',
                    block: 'start'
                });
            }
        });
    });

    // Intersection Observer for animations - earlier trigger for sections from reputation onwards
    // Different observer options for earlier sections vs later sections
    const earlyObserverOptions = {
        threshold: 0.1,
        rootMargin: '0px 0px -50px 0px'
    };
    
    const laterObserverOptions = {
        threshold: 0.1,
        rootMargin: '0px 0px 150px 0px' // Trigger much earlier
    };
    
    const createObserver = (options) => {
        return new IntersectionObserver(function(entries) {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    entry.target.style.opacity = '1';
                    entry.target.style.transform = 'translateY(0)';
                    entry.target.classList.add('animate-in');
                }
            });
        }, options);
    };
    
    const earlyObserver = createObserver(earlyObserverOptions);
    const laterObserver = createObserver(laterObserverOptions);
    
    // Get all sections and cards
    const heroSection = document.querySelector('.hero');
    const servicesSection = document.querySelector('.services');
    const laterSections = document.querySelectorAll('.reputation, .advantages, .business, .flexibility, .faq');
    const serviceCards = document.querySelectorAll('.service-card');
    const advantageCards = document.querySelectorAll('.advantage-card');
    const faqItemsForAnimation = document.querySelectorAll('.faq-item');
    
    // Apply early observer to hero and services
    if (heroSection) {
        heroSection.style.opacity = '0';
        heroSection.style.transform = 'translateY(50px)';
        heroSection.style.transition = 'opacity 0.8s ease, transform 0.8s ease';
        earlyObserver.observe(heroSection);
    }
    
    if (servicesSection) {
        servicesSection.style.opacity = '0';
        servicesSection.style.transform = 'translateY(50px)';
        servicesSection.style.transition = 'opacity 0.8s ease, transform 0.8s ease';
        earlyObserver.observe(servicesSection);
    }
    
    // Apply service cards with early observer
    serviceCards.forEach((card, index) => {
        card.style.opacity = '0';
        card.style.transform = 'translateY(50px)';
        card.style.transition = `opacity 0.6s ease ${index * 0.1}s, transform 0.6s ease ${index * 0.1}s`;
        earlyObserver.observe(card);
    });
    
    // Apply later observer to reputation and subsequent sections
    laterSections.forEach((section, index) => {
        section.style.opacity = '0';
        section.style.transform = 'translateY(50px)';
        section.style.transition = `opacity 0.8s ease ${index * 0.1}s, transform 0.8s ease ${index * 0.1}s`;
        laterObserver.observe(section);
    });
    
    // Apply later observer to advantage cards
    advantageCards.forEach((card, index) => {
        card.style.opacity = '0';
        card.style.transform = 'translateY(50px)';
        card.style.transition = `opacity 0.6s ease ${index * 0.15}s, transform 0.6s ease ${index * 0.15}s`;
        laterObserver.observe(card);
    });
    
    // Apply later observer to FAQ items
    faqItemsForAnimation.forEach((item, index) => {
        item.style.opacity = '0';
        item.style.transform = 'translateY(50px)';
        item.style.transition = `opacity 0.6s ease ${index * 0.1}s, transform 0.6s ease ${index * 0.1}s`;
        laterObserver.observe(item);
    });

    // Parallax effect for background elements
    window.addEventListener('scroll', function() {
        const scrolled = window.pageYOffset;
        const rate = scrolled * -0.5;
        
        const bgElements = document.querySelectorAll('.reputation-content::before, .business-content::before, .flexibility-content::before');
        bgElements.forEach(element => {
            if (element) {
                element.style.transform = `translateY(${rate}px)`;
            }
        });
    });

    // Add floating animation to service icons
    const serviceIcons = document.querySelectorAll('.service-icon');
    
    serviceIcons.forEach((icon, index) => {
        icon.style.animation = `float 3s ease-in-out ${index * 0.5}s infinite`;
    });

    // Enhanced button click effects with particles
    const buttons = document.querySelectorAll('.cta-button, .buy-btn');
    
    buttons.forEach(button => {
        button.addEventListener('click', function(e) {
            // Create multiple ripple particles
            for (let i = 0; i < 6; i++) {
                const particle = document.createElement('span');
                const rect = this.getBoundingClientRect();
                const size = Math.random() * 10 + 5;
                const x = e.clientX - rect.left + (Math.random() - 0.5) * 40;
                const y = e.clientY - rect.top + (Math.random() - 0.5) * 40;
                
                particle.style.width = particle.style.height = size + 'px';
                particle.style.left = x + 'px';
                particle.style.top = y + 'px';
                particle.classList.add('particle');
                
                this.appendChild(particle);
                
                setTimeout(() => {
                    particle.remove();
                }, 1000);
            }
        });
    });

    // Mouse move parallax effect
    document.addEventListener('mousemove', function(e) {
        const cards = document.querySelectorAll('.service-card, .advantage-card');
        const mouseX = e.clientX / window.innerWidth;
        const mouseY = e.clientY / window.innerHeight;
        
        cards.forEach((card, index) => {
            const intensity = (index % 2 === 0) ? 10 : -10;
            const xOffset = (mouseX - 0.5) * intensity;
            const yOffset = (mouseY - 0.5) * intensity;
            
            card.style.transform = `translate(${xOffset}px, ${yOffset}px)`;
        });
    });

    // CTA Button scroll action
    const ctaButton = document.querySelector('.cta-button');
    if (ctaButton) {
        ctaButton.addEventListener('click', function(e) {
            e.preventDefault();
            const servicesSection = document.querySelector('.services');
            if (servicesSection) {
                servicesSection.scrollIntoView({
                    behavior: 'smooth',
                    block: 'start'
                });
            }
        });
    }



  
});

// Add CSS for enhanced animations and effects
const style = document.createElement('style');
style.textContent = `
    .cta-button, .buy-btn {
        position: relative;
        overflow: hidden;
    }
    
    .particle {
        position: absolute;
        border-radius: 50%;
        background: rgba(255, 255, 255, 0.8);
        transform: scale(0);
        animation: particleFloat 1s ease-out forwards;
        pointer-events: none;
    }
    
    .ripple {
        position: absolute;
        border-radius: 50%;
        background: rgba(255, 255, 255, 0.3);
        transform: scale(0);
        animation: rippleEffect 0.6s ease-out forwards;
        pointer-events: none;
    }
    
    @keyframes particleFloat {
        0% {
            transform: scale(0) translateY(0);
            opacity: 1;
        }
        100% {
            transform: scale(2) translateY(-30px);
            opacity: 0;
        }
    }
    
    @keyframes rippleEffect {
        0% {
            transform: scale(0);
            opacity: 1;
        }
        100% {
            transform: scale(4);
            opacity: 0;
        }
    }
    
    @keyframes float {
        0%, 100% {
            transform: translateY(0px);
        }
        50% {
            transform: translateY(-10px);
        }
    }
    
    .animate-in {
        opacity: 1 !important;
        transform: translateY(0) !important;
    }
    
    .service-card, .advantage-card {
        will-change: transform;
        transition: transform 0.1s ease-out, box-shadow 0.4s ease, background 0.4s ease;
    }
    
    /* Glowing effects */
    .service-card:hover, .advantage-card:hover {
        box-shadow: 
            0 20px 40px rgba(0, 0, 0, 0.2),
            0 0 20px rgba(102, 126, 234, 0.3),
            inset 0 1px 0 rgba(255, 255, 255, 0.1);
    }
    
    .cta-button:hover, .buy-btn:hover {
        box-shadow: 
            0 15px 35px rgba(102, 126, 234, 0.4),
            0 0 20px rgba(102, 126, 234, 0.3);
    }
    
    /* Enhanced mobile menu link styles */
    .nav-menu a {
        position: relative;
        overflow: hidden;
    }
    
    /* Scrollbar styling */
    ::-webkit-scrollbar {
        width: 8px;
    }
    
    ::-webkit-scrollbar-track {
        background: rgba(0, 0, 0, 0.1);
    }
    
    ::-webkit-scrollbar-thumb {
        background: linear-gradient(45deg, #667eea, #764ba2);
        border-radius: 4px;
    }
    
    ::-webkit-scrollbar-thumb:hover {
        background: linear-gradient(45deg, #7c3aed, #8b5fbf);
    }
`;
document.head.appendChild(style);