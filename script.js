
// === БАЗА ДАННЫХ ===
const DB_PLACEHOLDER = /*!!DB_START!!*/ [{"id":1770247168261,"hash":2345,"name":"Долбаёб","price":"2500","category":"Аксессуары","color":"Черный","specs":"150см","description":"","images":["https://i.postimg.cc/dQxXFRM8/PXL-20260203-154741725.jpg"]}] /*!!DB_END!!*/;

let products = (DB_PLACEHOLDER.length > 0) 
    ? DB_PLACEHOLDER 
    : JSON.parse(localStorage.getItem('gamidov_db_v6') || '[]');

// === КОРЗИНА ===
let cart = JSON.parse(localStorage.getItem('gamidov_cart') || '[]');

// === НАСТРОЙКИ ===
let telegramLink = localStorage.getItem('gamidov_telegram') || "https://t.me/klichkhanov";
const ADMIN_PASS = "20072504";
let currentProduct = null;
let isDarkMode = true;

// === КАТЕГОРИИ ===
let categories = ['Кроссовки', 'Куртки', 'Футболки', 'Штаны', 'Джинсы', 'Аксессуары'];

// === ИНИЦИАЛИЗАЦИЯ ===
document.addEventListener("DOMContentLoaded", () => {
    renderGrid(products);
    updateCartUI();
    document.getElementById('telegram-link').value = telegramLink;
    renderAdminList();
    renderAdminCategories();
});

// === ТЕМА ===
function toggleTheme() {
    isDarkMode = !isDarkMode;
    document.body.setAttribute('data-theme', isDarkMode ? 'dark' : 'light');
    const icon = document.getElementById('theme-icon');
    icon.classList.remove(isDarkMode ? 'ph-sun' : 'ph-moon');
    icon.classList.add(isDarkMode ? 'ph-moon' : 'ph-sun');
}

// === КОРЗИНА ===
function addToCart(productId) {
    const product = products.find(p => p.id === productId);
    if (!product) return;
    
    const existingItem = cart.find(item => item.id === productId);
    
    if (existingItem) {
        existingItem.quantity += 1;
    } else {
        cart.push({
            ...product,
            quantity: 1
        });
    }
    
    saveCart();
    updateCartUI();
}

function addToCartFromProductView() {
    if (currentProduct) {
        addToCart(currentProduct.id);
        toggleModal('cartModal');
    }
}

function removeFromCart(productId) {
    cart = cart.filter(item => item.id !== productId);
    saveCart();
    updateCartUI();
}

function updateCartUI() {
    const totalItems = cart.reduce((sum, item) => sum + item.quantity, 0);
    document.getElementById('cart-count').textContent = totalItems;
    
    const cartItems = document.getElementById('cart-items');
    if (cart.length === 0) {
        cartItems.innerHTML = '<div style="text-align:center; padding:40px; color:var(--text-sec)">Корзина пуста</div>';
        document.getElementById('cart-total-price').textContent = '0 ₽';
        return;
    }
    
    cartItems.innerHTML = cart.map(item => `
        <div class="cart-item">
            <img src="${getSafeImage(item.images[0])}" class="cart-item-img" onerror="imgError(this)">
            <div class="cart-item-info">
                <div class="cart-item-title">${item.name}</div>
                <div class="cart-item-price">${item.price} ₽ × ${item.quantity} = ${item.price * item.quantity} ₽</div>
            </div>
            <div class="cart-item-controls">
                <div class="cart-item-qty">${item.quantity}</div>
                <button class="cart-item-remove" onclick="removeFromCart(${item.id})">
                    <i class="ph ph-trash"></i>
                </button>
            </div>
        </div>
    `).join('');
    
    const totalPrice = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
    document.getElementById('cart-total-price').textContent = totalPrice + ' ₽';
}

function saveCart() {
    localStorage.setItem('gamidov_cart', JSON.stringify(cart));
}

// === ОФОРМЛЕНИЕ ЗАКАЗА ===
function openCheckoutForm() {
    if (cart.length === 0) {
        alert('Корзина пуста!');
        return;
    }
    
    toggleModal('cartModal');
    
    const orderSummary = document.getElementById('order-summary');
    const totalPrice = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
    
    orderSummary.innerHTML = `
        <strong>Ваш заказ:</strong><br>
        ${cart.map(item => `• ${item.name} - ${item.quantity} шт. × ${item.price} ₽ = ${item.price * item.quantity} ₽`).join('<br>')}
        <br><br>
        <strong>Итого: ${totalPrice} ₽</strong>
    `;
    
    setTimeout(() => {
        toggleModal('checkoutModal');
    }, 300);
}

function sendOrderToTelegram() {
    const firstName = document.getElementById('order-firstname').value;
    const lastName = document.getElementById('order-lastname').value;
    const email = document.getElementById('order-email').value;
    const phone = document.getElementById('order-phone').value;
    const address = document.getElementById('order-address').value;
    const comment = document.getElementById('order-comment').value;
    
    if (!firstName || !lastName || !email || !phone) {
        alert('Пожалуйста, заполните обязательные поля (Имя, Фамилия, Email, Телефон)');
        return;
    }
    
    const totalPrice = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
    
    let message = `🛒 *НОВЫЙ ЗАКАЗ* 🛒\n\n`;
    message += `👤 *Клиент:* ${firstName} ${lastName}\n`;
    message += `📧 *Email:* ${email}\n`;
    message += `📞 *Телефон:* ${phone}\n`;
    message += `📍 *Адрес:* ${address || 'Не указан'}\n\n`;
    
    message += `🛍️ *Товары:*\n`;
    cart.forEach((item, index) => {
        message += `${index + 1}. ${item.name}\n`;
        message += `   Код: #${item.hash}\n`;
        message += `   Цена: ${item.price} ₽ × ${item.quantity} = ${item.price * item.quantity} ₽\n\n`;
    });
    
    message += `💰 *Общая сумма:* ${totalPrice} ₽\n\n`;
    
    if (comment) {
        message += `💬 *Комментарий клиента:*\n${comment}\n\n`;
    }
    
    message += `🕒 *Время заказа:* ${new Date().toLocaleString()}\n`;
    message += `🆔 *ID заказа:* ${Date.now()}`;
    
    // Получаем ссылку
    let telegramUrl = telegramLink.trim();
    
    // Проверяем формат и чистим
    if (!telegramUrl.startsWith('https://t.me/')) {
        telegramUrl = 'https://t.me/' + telegramUrl.replace('t.me/', '').replace('@', '');
    }
    
    // Формируем финальную ссылку
    const url = `${telegramUrl}?text=${encodeURIComponent(message)}`;
    
    // Открываем в новой вкладке
    window.open(url, '_blank');
    
    // Очищаем корзину
    cart = [];
    saveCart();
    updateCartUI();
    
    // Закрываем модалку
    toggleModal('checkoutModal');
    
    // Очищаем форму
    document.getElementById('order-firstname').value = '';
    document.getElementById('order-lastname').value = '';
    document.getElementById('order-email').value = '';
    document.getElementById('order-phone').value = '';
    document.getElementById('order-address').value = '';
    document.getElementById('order-comment').value = '';
}

// === ПОИСК ПО НАЗВАНИЮ ===
function searchProducts(query) {
    if (!query.trim()) {
        renderGrid(products);
        return;
    }
    
    const searchTerm = query.toLowerCase();
    const filtered = products.filter(p => 
        p.name.toLowerCase().includes(searchTerm) ||
        (p.description && p.description.toLowerCase().includes(searchTerm)) ||
        (p.color && p.color.toLowerCase().includes(searchTerm))
    );
    
    renderGrid(filtered);
}

// === ИЗОБРАЖЕНИЯ ===
function getSafeImage(url) {
    return (url && url.length > 5) ? url : 'https://placehold.co/400x400/222/fff?text=No+Photo';
}

function imgError(img) {
    img.onerror = null;
    img.src = 'https://placehold.co/400x400/333/fff?text=Error';
}

// === ГРИД ТОВАРОВ ===
function renderGrid(list) {
    const grid = document.getElementById('grid');
    if(list.length === 0) {
        grid.innerHTML = `<div style="grid-column:span 2; text-align:center; color:var(--text-sec); padding:40px;">Товаров не найдено</div>`;
        return;
    }
    grid.innerHTML = list.map(p => {
        const img = getSafeImage(p.images[0]);
        return `
        <div class="card glass">
            <div class="card-img-wrap">
                <div class="badge">#${p.hash}</div>
                <img src="${img}" class="card-img" onerror="imgError(this)">
            </div>
            <div class="card-info">
                <span style="font-size:0.75rem; color:var(--text-sec); text-transform:uppercase;">${p.category}</span>
                <div style="margin-top:5px;">
                    <div style="font-weight:700; font-size:1rem; overflow:hidden; white-space:nowrap; text-overflow:ellipsis;">${p.name}</div>
                    <div style="font-weight:600; margin-top:4px;">${p.price} ₽</div>
                </div>
                <div class="card-actions">
                    <button class="card-btn card-btn-add" onclick="addToCart(${p.id})">В корзину</button>
                    <button class="card-btn card-btn-view" onclick="openProduct(${p.id})">Смотреть</button>
                </div>
            </div>
        </div>`;
    }).join('');
}

function filter(cat, btn) {
    document.querySelectorAll('.cat-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    if(cat === 'Все') renderGrid(products);
    else renderGrid(products.filter(p => p.category === cat));
}

// === ПРОСМОТР ТОВАРА ===
function openProduct(id) {
    const p = products.find(x => x.id === id);
    if(!p) return;
    currentProduct = p;

    document.getElementById('p-name').innerText = p.name;
    document.getElementById('p-price').innerText = p.price + ' ₽';
    document.getElementById('p-desc').innerText = p.description || "Нет описания";
    document.getElementById('p-cat').innerText = p.category;
    document.getElementById('p-hash').innerText = '#' + p.hash;
    document.getElementById('p-color').innerText = p.color || "Не указан";
    document.getElementById('p-specs').innerText = p.specs || "Нет данных";

    const gallery = document.getElementById('p-gallery');
    gallery.innerHTML = p.images.map(url => `<img src="${getSafeImage(url)}" onerror="imgError(this)">`).join('');

    document.getElementById('product-view').classList.add('active');
}

function closeProduct() {
    document.getElementById('product-view').classList.remove('active');
}

// === AI БОТ (УМНЫЙ СТИЛИСТ) ===
function handleEnter(e) { 
    if(e.key === 'Enter') askAI(); 
}

// Маппинг для рекомендаций
const styleCombinations = {
    'Футболки': ['Штаны', 'Джинсы', 'Кроссовки'],
    'Кроссовки': ['Футболки', 'Штаны', 'Джинсы'],
    'Куртки': ['Футболки', 'Штаны', 'Кроссовки'],
    'Штаны': ['Футболки', 'Куртки', 'Кроссовки'],
    'Джинсы': ['Футболки', 'Куртки', 'Кроссовки'],
    'Аксессуары': ['Футболки', 'Куртки', 'Штаны']
};

function askAI() {
    const input = document.getElementById('aiInput');
    const txt = input.value.trim().toLowerCase();
    if(!txt) return;
    
    addMsg(input.value, 'user');
    input.value = '';

    setTimeout(() => {
        // Поиск по ID
        if(txt.startsWith('#')) {
            const idSearch = txt.replace('#', '');
            const found = products.find(p => p.hash == idSearch);
            if(found) {
                addMsg(`✅ Нашел товар по номеру #${idSearch}:`, 'bot');
                addCardMsg(found);
                // Ищем рекомендации
                findRecommendations(found);
            } else {
                addMsg(`❌ Товар с номером #${idSearch} не найден.`, 'bot');
            }
            return;
        }

        // Поиск по ключевым словам
        const keywords = txt.split(' ');
        const matches = products.filter(p => {
            const content = (p.name + ' ' + (p.description || '') + ' ' + p.category + ' ' + (p.color || '')).toLowerCase();
            return keywords.some(k => content.includes(k));
        });

        if(matches.length > 0) {
            addMsg(`✨ Нашел ${matches.length} товар(ов):`, 'bot');
            
            // Показываем первый товар
            const mainProduct = matches[0];
            addCardMsg(mainProduct);
            
            // Ищем рекомендации для него
            findRecommendations(mainProduct);
            
            if(matches.length > 1) {
                setTimeout(() => {
                    addMsg(`Еще ${matches.length - 1} похожих товаров:`, 'bot');
                    matches.slice(1, 3).forEach(item => addCardMsg(item));
                }, 500);
            }
        } else {
            addMsg(`🤔 Не нашел точных совпадений. Попробуйте описать иначе или посмотрите наши товары:`, 'bot');
            setTimeout(() => {
                const randomProducts = [...products].sort(() => 0.5 - Math.random()).slice(0, 3);
                randomProducts.forEach(item => addCardMsg(item));
            }, 500);
        }
    }, 600);
}

function findRecommendations(product) {
    const recommendedCats = styleCombinations[product.category] || [];
    if (recommendedCats.length === 0) return;
    
    setTimeout(() => {
        addMsg(`🎯 К "${product.name}" отлично подойдут:`, 'bot');
        
        // Берем по одному товару из рекомендованных категорий
        recommendedCats.forEach(cat => {
            const items = products.filter(p => p.category === cat && p.id !== product.id);
            if (items.length > 0) {
                const randomItem = items[Math.floor(Math.random() * items.length)];
                addCardMsg(randomItem);
            }
        });
        
        addMsg(`Хотите собрать полный образ с этими товарами?`, 'bot');
    }, 800);
}

function addMsg(text, type) {
    const box = document.getElementById('chat-box');
    const div = document.createElement('div');
    div.className = `msg ${type}`;
    div.innerHTML = text;
    box.appendChild(div);
    box.scrollTop = box.scrollHeight;
}

function addCardMsg(p) {
    const box = document.getElementById('chat-box');
    const div = document.createElement('div');
    div.className = 'chat-product';
    div.innerHTML = `
        <img src="${getSafeImage(p.images[0])}" onerror="imgError(this)">
        <div class="chat-p-info">
            <div style="font-weight:bold; font-size:0.8rem;">${p.name}</div>
            <div style="font-size:0.8rem;">${p.price} ₽</div>
            <button class="chat-btn" onclick="openProduct(${p.id}); toggleModal('aiModal')">Открыть</button>
        </div>
    `;
    box.appendChild(div);
    box.scrollTop = box.scrollHeight;
}

// === МОДАЛЬНЫЕ ОКНА ===
function toggleModal(id) {
    const el = document.getElementById(id);
    if(el.style.display === 'flex') {
        el.classList.remove('active');
        setTimeout(() => el.style.display = 'none', 300);
    } else {
        el.style.display = 'flex';
        setTimeout(() => el.classList.add('active'), 10);
    }
}

// === АДМИНКА ===
function openAdmin() { 
    document.getElementById('login-screen').style.display = 'block';
    document.getElementById('admin-panel').style.display = 'none';
    document.getElementById('admin-pass').value = '';
    toggleModal('adminModal'); 
}

function checkAdmin() {
    const passInput = document.getElementById('admin-pass');
    if(passInput.value === ADMIN_PASS) {
        document.getElementById('login-screen').style.display = 'none';
        document.getElementById('admin-panel').style.display = 'block';
        renderAdminList();
        renderAdminCategories();
    } else { 
        alert("Неверный пароль");
        passInput.value = '';
    }
}

// Управление категориями
function renderAdminCategories() {
    const container = document.getElementById('admin-categories');
    if (!container) return;
    
    container.innerHTML = categories.map(cat => `
        <div style="background:rgba(255,255,255,0.05); padding:10px; margin-bottom:8px; border-radius:8px; display:flex; justify-content:space-between; align-items:center;">
            <span style="font-size:0.9rem;">${cat}</span>
            <button onclick="deleteCategory('${cat}')" style="color:#ff4757; background:none; border:none; cursor:pointer;">
                <i class="ph ph-trash" style="font-size:1.2rem;"></i>
            </button>
        </div>
    `).join('');
}

function addCategory() {
    const newCatInput = document.getElementById('new-category');
    const newCat = newCatInput.value.trim();
    
    if (!newCat) {
        alert('Введите название категории');
        return;
    }
    
    if (categories.includes(newCat)) {
        alert('Такая категория уже существует');
        return;
    }
    
    categories.push(newCat);
    
    // Обновляем селект в форме добавления товара
    const select = document.getElementById('add-cat');
    const option = document.createElement('option');
    option.value = newCat;
    option.textContent = newCat;
    select.appendChild(option);
    
    // Обновляем отображение категорий в админке
    renderAdminCategories();
    
    // Обновляем категории на главной странице
    updateMainCategories();
    
    newCatInput.value = '';
    alert('Категория добавлена!');
}

function deleteCategory(category) {
    if (confirm(`Удалить категорию "${category}"? Товары в этой категории останутся, но их нужно будет перераспределить.`)) {
        categories = categories.filter(cat => cat !== category);
        
        // Обновляем селект
        const select = document.getElementById('add-cat');
        select.innerHTML = '';
        categories.forEach(cat => {
            const option = document.createElement('option');
            option.value = cat;
            option.textContent = cat;
            select.appendChild(option);
        });
        
        // Обновляем отображение
        renderAdminCategories();
        updateMainCategories();
        
        alert('Категория удалена!');
    }
}

function updateMainCategories() {
    const catsContainer = document.querySelector('.cats');
    if (!catsContainer) return;
    
    // Оставляем только кнопку "Все"
    const allBtn = catsContainer.querySelector('.cat-btn[onclick*="Все"]');
    catsContainer.innerHTML = '';
    catsContainer.appendChild(allBtn);
    
    // Добавляем остальные категории
    categories.forEach(cat => {
        const btn = document.createElement('button');
        btn.className = 'cat-btn';
        btn.textContent = cat;
        btn.onclick = function(e) { filter(cat, this); };
        catsContainer.appendChild(btn);
    });
}

function addProduct() {
    const name = document.getElementById('add-name').value;
    const price = document.getElementById('add-price').value;
    const cat = document.getElementById('add-cat').value;
    const color = document.getElementById('add-color').value;
    const specs = document.getElementById('add-specs').value;
    const desc = document.getElementById('add-desc').value;
    const imgsRaw = document.getElementById('add-imgs').value;
    
    if(!name || !price || !imgsRaw) return alert("Нужно: Название, Цена и Фото!");

    const newProd = {
        id: Date.now(),
        hash: Math.floor(1000 + Math.random() * 9000),
        name, 
        price, 
        category: cat, 
        color, 
        specs, 
        description: desc,
        images: imgsRaw.split(',').map(s=>s.trim())
    };

    products.unshift(newProd);
    saveToLocal();
    renderGrid(products);
    renderAdminList();
    
    alert("Товар добавлен! Не забудь нажать 'СКАЧАТЬ САЙТ', чтобы сохранить изменения в файле.");
    
    // Очистка полей
    document.getElementById('add-name').value = '';
    document.getElementById('add-price').value = '';
    document.getElementById('add-color').value = '';
    document.getElementById('add-specs').value = '';
    document.getElementById('add-desc').value = '';
    document.getElementById('add-imgs').value = '';
}

function deleteProduct(id) {
    if(confirm("Удалить?")) {
        products = products.filter(p => p.id !== id);
        saveToLocal();
        renderGrid(products);
        renderAdminList();
    }
}

function renderAdminList() {
    const list = document.getElementById('admin-list');
    list.innerHTML = products.map(p => `
        <div style="background:rgba(255,255,255,0.05); padding:10px; margin-bottom:8px; border-radius:8px; display:flex; justify-content:space-between; align-items:center;">
            <div style="display:flex; align-items:center; gap:10px;">
                <img src="${getSafeImage(p.images[0])}" style="width:40px; height:40px; border-radius:4px; object-fit:cover;">
                <div>
                    <div style="font-size:0.9rem; font-weight:600;">${p.name}</div>
                    <div style="font-size:0.8rem; color:var(--text-sec);">${p.category} | ${p.price} ₽</div>
                </div>
            </div>
            <button onclick="deleteProduct(${p.id})" style="color:#ff4757; background:none; border:none; cursor:pointer;">
                <i class="ph ph-trash" style="font-size:1.2rem;"></i>
            </button>
        </div>
    `).join('');
}

function saveToLocal() {
    localStorage.setItem('gamidov_db_v6', JSON.stringify(products));
    telegramLink = document.getElementById('telegram-link').value;
    localStorage.setItem('gamidov_telegram', telegramLink);
    localStorage.setItem('gamidov_categories', JSON.stringify(categories));
}

// === ЭКСПОРТ ===
function saveSite() {
    saveToLocal();
    
    const htmlContent = document.documentElement.outerHTML;
    const dbString = JSON.stringify(products);
    
    const newHtml = htmlContent.replace(
        /\/\*!!DB_START!!\*\/.*?\/\*!!DB_END!!\*\//s, 
        `/*!!DB_START!!*/ ${dbString} /*!!DB_END!!*/`
    );

    const blob = new Blob([newHtml], {type: "text/html"});
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = "index.html"; 
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    
    alert('Сайт сохранен как index.html');
}
// === PWA ФУНКЦИИ ===

// Проверка поддержки PWA
function checkPWAFeatures() {
    const features = {
        serviceWorker: 'serviceWorker' in navigator,
        pushNotifications: 'PushManager' in window,
        backgroundSync: 'SyncManager' in window,
        installPrompt: 'onbeforeinstallprompt' in window,
        standalone: window.matchMedia('(display-mode: standalone)').matches
    };
    
    console.log('PWA возможности:', features);
    return features;
}

// Отображение онлайн статуса в интерфейсе (добавьте в HTML)
function showOnlineStatus() {
    // Добавьте этот элемент в навигацию или другое место
    const statusHTML = `
        <div id="online-status" style="font-size:0.7rem; padding:2px 6px; border-radius:10px; 
              background:${navigator.onLine ? 'rgba(76, 175, 80, 0.2)' : 'rgba(255, 71, 87, 0.2)'}; 
              color:${navigator.onLine ? '#4CAF50' : '#ff4757'}; 
              margin-left:10px;">
            ${navigator.onLine ? '✅ Онлайн' : '❌ Офлайн'}
        </div>
    `;
    
    // Добавить в навигацию (пример)
    const navIcons = document.querySelector('.nav-icons');
    if (navIcons && !document.getElementById('online-status')) {
        navIcons.insertAdjacentHTML('beforeend', statusHTML);
    }
}

// Офлайн хранение данных
function saveOfflineData(key, data) {
    if (!navigator.onLine) {
        console.log('Сохранение данных для офлайн-использования:', key);
        localStorage.setItem(`offline_${key}`, JSON.stringify({
            data: data,
            timestamp: Date.now()
        }));
        
        // Планируем синхронизацию при появлении сети
        if ('serviceWorker' in navigator && 'SyncManager' in window) {
            navigator.serviceWorker.ready.then(registration => {
                return registration.sync.register('sync-cart');
            });
        }
    }
}

// Синхронизация офлайн данных при восстановлении соединения
function syncOfflineData() {
    if (navigator.onLine) {
        // Синхронизируем корзину
        const offlineCart = localStorage.getItem('offline_cart');
        if (offlineCart) {
            try {
                const cartData = JSON.parse(offlineCart);
                // Здесь можно отправить данные на сервер
                console.log('Синхронизация корзины:', cartData);
                localStorage.removeItem('offline_cart');
            } catch (error) {
                console.error('Ошибка синхронизации корзины:', error);
            }
        }
        
        // Синхронизируем заказы
        const offlineOrders = localStorage.getItem('offline_orders');
        if (offlineOrders) {
            try {
                const orders = JSON.parse(offlineOrders);
                // Отправляем заказы на сервер
                orders.forEach(order => {
                    sendOfflineOrder(order);
                });
                localStorage.removeItem('offline_orders');
            } catch (error) {
                console.error('Ошибка синхронизации заказов:', error);
            }
        }
    }
}

// Отправка офлайн заказа
function sendOfflineOrder(order) {
    console.log('Отправка офлайн-заказа:', order);
    // Здесь реализуйте отправку на ваш сервер
    // После успешной отправки можно уведомить пользователя
}

// Обновленная функция отправки в Telegram с поддержкой офлайн
function sendOrderToTelegram() {
    const firstName = document.getElementById('order-firstname').value;
    const lastName = document.getElementById('order-lastname').value;
    const email = document.getElementById('order-email').value;
    const phone = document.getElementById('order-phone').value;
    const address = document.getElementById('order-address').value;
    const comment = document.getElementById('order-comment').value;
    
    if (!firstName || !lastName || !email || !phone) {
        alert('Пожалуйста, заполните обязательные поля (Имя, Фамилия, Email, Телефон)');
        return;
    }
    
    const totalPrice = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
    
    let message = `🛒 *НОВЫЙ ЗАКАЗ* 🛒\n\n`;
    message += `👤 *Клиент:* ${firstName} ${lastName}\n`;
    message += `📧 *Email:* ${email}\n`;
    message += `📞 *Телефон:* ${phone}\n`;
    message += `📍 *Адрес:* ${address || 'Не указан'}\n\n`;
    
    message += `🛍️ *Товары:*\n`;
    cart.forEach((item, index) => {
        message += `${index + 1}. ${item.name}\n`;
        message += `   Код: #${item.hash}\n`;
        message += `   Цена: ${item.price} ₽ × ${item.quantity} = ${item.price * item.quantity} ₽\n\n`;
    });
    
    message += `💰 *Общая сумма:* ${totalPrice} ₽\n\n`;
    
    if (comment) {
        message += `💬 *Комментарий клиента:*\n${comment}\n\n`;
    }
    
    message += `🕒 *Время заказа:* ${new Date().toLocaleString()}\n`;
    message += `🆔 *ID заказа:* ${Date.now()}`;
    
    // Получаем ссылку
    let telegramUrl = telegramLink.trim();
    
    // Проверяем формат и чистим
    if (!telegramUrl.startsWith('https://t.me/')) {
        telegramUrl = 'https://t.me/' + telegramUrl.replace('t.me/', '').replace('@', '');
    }
    
    // Проверяем онлайн статус
    if (!navigator.onLine) {
        // Сохраняем заказ для офлайн
        const offlineOrder = {
            message: message,
            customer: { firstName, lastName, email, phone, address },
            cart: cart,
            total: totalPrice,
            timestamp: Date.now()
        };
        
        saveOfflineData('order', offlineOrder);
        alert('Вы в офлайн-режиме. Заказ сохранен и будет отправлен при восстановлении соединения.');
        
        // Очищаем корзину
        cart = [];
        saveCart();
        updateCartUI();
        
        // Закрываем модалку
        toggleModal('checkoutModal');
        
        // Очищаем форму
        document.getElementById('order-firstname').value = '';
        document.getElementById('order-lastname').value = '';
        document.getElementById('order-email').value = '';
        document.getElementById('order-phone').value = '';
        document.getElementById('order-address').value = '';
        document.getElementById('order-comment').value = '';
        
        return;
    }
    
    // Если онлайн - отправляем сразу
    const url = `${telegramUrl}?text=${encodeURIComponent(message)}`;
    
    // Открываем в новой вкладке
    window.open(url, '_blank');
    
    // Очищаем корзину
    cart = [];
    saveCart();
    updateCartUI();
    
    // Закрываем модалку
    toggleModal('checkoutModal');
    
    // Очищаем форму
    document.getElementById('order-firstname').value = '';
    document.getElementById('order-lastname').value = '';
    document.getElementById('order-email').value = '';
    document.getElementById('order-phone').value = '';
    document.getElementById('order-address').value = '';
    document.getElementById('order-comment').value = '';
}

// === ИНИЦИАЛИЗАЦИЯ ===
document.addEventListener("DOMContentLoaded", () => {
    renderGrid(products);
    updateCartUI();
    document.getElementById('telegram-link').value = telegramLink;
    renderAdminList();
    renderAdminCategories();
    
    // Инициализация PWA функций
    checkPWAFeatures();
    showOnlineStatus();
    
    // Синхронизация данных при загрузке
    syncOfflineData();
    
    // Обновляем статус при изменении соединения
    window.addEventListener('online', () => {
        showOnlineStatus();
        syncOfflineData();
        // Можно показать уведомление
        showNotification('Соединение восстановлено!', 'Ваши данные будут синхронизированы.');
    });
    
    window.addEventListener('offline', () => {
        showOnlineStatus();
        // Можно показать уведомление
        showNotification('Вы в офлайн-режиме', 'Некоторые функции могут быть ограничены.');
    });
});

// Функция для показа уведомлений
function showNotification(title, body) {
    if ('Notification' in window && Notification.permission === 'granted') {
        new Notification(title, {
            body: body,
            icon: 'icon-72x72.png'
        });
    }
}

// Запрос разрешения на уведомления
function requestNotificationPermission() {
    if ('Notification' in window) {
        Notification.requestPermission().then(permission => {
            console.log('Разрешение на уведомления:', permission);
            if (permission === 'granted') {
                // Можно подписаться на push-уведомления
                subscribeToPushNotifications();
            }
        });
    }
}

// Подписка на push-уведомления
function subscribeToPushNotifications() {
    if ('serviceWorker' in navigator && 'PushManager' in window) {
        navigator.serviceWorker.ready.then(registration => {
            registration.pushManager.subscribe({
                userVisibleOnly: true,
                applicationServerKey: urlBase64ToUint8Array('YOUR_PUBLIC_VAPID_KEY')
            }).then(subscription => {
                console.log('Подписка на push-уведомления:', subscription);
                // Отправьте subscription на ваш сервер
            });
        });
    }
}

// Вспомогательная функция для VAPID ключей
function urlBase64ToUint8Array(base64String) {
    const padding = '='.repeat((4 - base64String.length % 4) % 4);
    const base64 = (base64String + padding)
        .replace(/\-/g, '+')
        .replace(/_/g, '/');
    
    const rawData = window.atob(base64);
    const outputArray = new Uint8Array(rawData.length);
    
    for (let i = 0; i < rawData.length; ++i) {
        outputArray[i] = rawData.charCodeAt(i);
    }
    return outputArray;
}

// ... остальной код остается без изменений