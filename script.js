(function(){
        "use strict";

        // ---------- STATE ----------
        let allProducts = [];
        let filteredProducts = [];   // after search + category
        let currentCategory = 'All';
        let searchTerm = '';
        let currentSort = 'default';
        let currentPage = 1;
        const itemsPerPage = 8;

        // Cart (localStorage)
        let cart = [];

        // DOM elements
        const gridEl = document.getElementById('product-grid');
        const paginationEl = document.getElementById('pagination');
        const categoryContainer = document.getElementById('category-buttons');
        const searchInput = document.getElementById('search-input');
        const searchBtn = document.getElementById('search-btn');
        const sortSelect = document.getElementById('sort-select');
        const clearFiltersBtn = document.getElementById('clear-filters');
        const cartToggle = document.getElementById('cart-toggle');
        const cartDrawer = document.getElementById('cart-drawer');
        const overlay = document.getElementById('overlay');
        const closeCart = document.getElementById('close-cart');
        const cartItemsContainer = document.getElementById('cart-items-container');
        const cartTotalEl = document.getElementById('cart-total');
        const cartCountSpan = document.getElementById('cart-count');
        const clearCartBtn = document.getElementById('clear-cart-btn');

        // ---------- API FETCH ----------
        async function fetchProducts() {
            try {
                const res = await fetch('https://kolzsticks.github.io/Free-Ecommerce-Products-Api/main/products.json');
                if (!res.ok) throw new Error('Network error');
                const data = await res.json();
                allProducts = data;
                // Extract unique categories
                const categories = [...new Set(data.map(p => p.category))];
                renderCategoryButtons(categories);
                // initial load
                applyFiltersAndSort();
            } catch (err) {
                console.error(err);
                gridEl.innerHTML = `<div class="no-products">⚠️ Could not load products. Please try again.</div>`;
            }
        }

        // ---------- RENDER CATEGORY BUTTONS ----------
        function renderCategoryButtons(categories) {
            const buttons = ['All', ...categories].map(cat => {
                return `<button class="cat-btn ${cat === currentCategory ? 'active' : ''}" data-category="${cat}">${cat}</button>`;
            }).join('');
            categoryContainer.innerHTML = buttons;

            document.querySelectorAll('.cat-btn').forEach(btn => {
                btn.addEventListener('click', (e) => {
                    document.querySelectorAll('.cat-btn').forEach(b => b.classList.remove('active'));
                    btn.classList.add('active');
                    currentCategory = btn.dataset.category;
                    currentPage = 1;
                    applyFiltersAndSort();
                });
            });
        }

        // ---------- FILTER + SORT + PAGINATE LOGIC ----------
        function filterProducts() {
            let result = [...allProducts];

            // category filter
            if (currentCategory !== 'All') {
                result = result.filter(p => p.category === currentCategory);
            }

            // search filter (name, description, keywords)
            if (searchTerm.trim() !== '') {
                const term = searchTerm.trim().toLowerCase();
                result = result.filter(p => 
                    p.name.toLowerCase().includes(term) ||
                    (p.description && p.description.toLowerCase().includes(term)) ||
                    (p.keywords && p.keywords.some(kw => kw.toLowerCase().includes(term)))
                );
            }

            // sorting
            switch (currentSort) {
                case 'price-asc':
                    result.sort((a,b) => a.priceCents - b.priceCents);
                    break;
                case 'price-desc':
                    result.sort((a,b) => b.priceCents - a.priceCents);
                    break;
                case 'name-asc':
                    result.sort((a,b) => a.name.localeCompare(b.name));
                    break;
                case 'name-desc':
                    result.sort((a,b) => b.name.localeCompare(a.name));
                    break;
                default:
                    break;
            }
            return result;
        }

        function applyFiltersAndSort() {
            filteredProducts = filterProducts();
            renderProductGrid();
            renderPagination();
            updateCartUI();
        }

        // ---------- RENDER GRID ----------
        function renderProductGrid() {
            const start = (currentPage - 1) * itemsPerPage;
            const paginatedItems = filteredProducts.slice(start, start + itemsPerPage);

            if (paginatedItems.length === 0) {
                gridEl.innerHTML = `<div class="no-products"><i class="fa-regular fa-face-frown"></i> No products match. Try adjusting filters.</div>`;
                return;
            }

            const html = paginatedItems.map(product => {
                const price = (product.priceCents / 100).toFixed(2);
                const stars = product.rating?.stars || 0;
                const starCount = product.rating?.count || 0;
                const fullStars = Math.floor(stars);
                const halfStar = stars % 1 >= 0.5 ? 1 : 0;
                const emptyStars = 5 - fullStars - halfStar;
                let starHtml = '';
                for (let i=0; i<fullStars; i++) starHtml += '<i class="fas fa-star"></i>';
                if (halfStar) starHtml += '<i class="fas fa-star-half-alt"></i>';
                for (let i=0; i<emptyStars; i++) starHtml += '<i class="far fa-star"></i>';
                
                return `
                <div class="product-card">
                    <img class="product-img" src="${product.image}" alt="${product.name}" loading="lazy">
                    <div class="product-category">${product.category}</div>
                    <div class="product-name">${product.name}</div>
                    <div class="rating">
                        <span class="stars">${starHtml}</span>
                        <span>(${starCount})</span>
                    </div>
                    <div class="price">$${price} <small>USD</small></div>
                    <button class="add-to-cart" data-id="${product.id}" data-name="${product.name}" data-price="${product.priceCents}" data-image="${product.image}">
                        <i class="fas fa-cart-plus"></i> Add to cart
                    </button>
                </div>`;
            }).join('');
            gridEl.innerHTML = html;

            // Attach add to cart events
            document.querySelectorAll('.add-to-cart').forEach(btn => {
                btn.addEventListener('click', (e) => {
                    const id = btn.dataset.id;
                    const name = btn.dataset.name;
                    const priceCents = parseInt(btn.dataset.price);
                    const image = btn.dataset.image;
                    addToCart(id, name, priceCents, image);
                });
            });
        }

        // ---------- PAGINATION ----------
        function renderPagination() {
            const totalPages = Math.ceil(filteredProducts.length / itemsPerPage);
            if (totalPages <= 1) {
                paginationEl.innerHTML = '';
                return;
            }

            let paginationHtml = `
                <button class="page-btn" ${currentPage === 1 ? 'disabled' : ''} data-page="prev"><i class="fas fa-chevron-left"></i></button>
            `;
            for (let i = 1; i <= totalPages; i++) {
                paginationHtml += `<button class="page-btn ${i === currentPage ? 'active' : ''}" data-page="${i}">${i}</button>`;
            }
            paginationHtml += `<button class="page-btn" ${currentPage === totalPages ? 'disabled' : ''} data-page="next"><i class="fas fa-chevron-right"></i></button>`;
            
            paginationEl.innerHTML = paginationHtml;
            
            document.querySelectorAll('[data-page]').forEach(btn => {
                btn.addEventListener('click', (e) => {
                    const page = btn.dataset.page;
                    if (btn.disabled) return;
                    if (page === 'prev') currentPage--;
                    else if (page === 'next') currentPage++;
                    else currentPage = parseInt(page);
                    
                    renderProductGrid();
                    renderPagination();
                    window.scrollTo({ top: 300, behavior: 'smooth' });
                });
            });
        }

        // ---------- CART (LocalStorage) ----------
        function loadCartFromStorage() {
            const stored = localStorage.getItem('miniMart_cart');
            if (stored) {
                try { cart = JSON.parse(stored); } catch(e){ cart = []; }
            } else {
                cart = [];
            }
            updateCartUI();
        }

        function saveCart() {
            localStorage.setItem('miniMart_cart', JSON.stringify(cart));
            updateCartUI();
        }

        function addToCart(id, name, priceCents, image) {
            const existing = cart.find(item => item.id === id);
            if (existing) {
                existing.quantity += 1;
            } else {
                cart.push({ id, name, priceCents, image, quantity: 1 });
            }
            saveCart();
            // optional feedback
        }

        function removeFromCart(id) {
            cart = cart.filter(item => item.id !== id);
            saveCart();
            renderCartItems();
        }

        function updateQuantity(id, delta) {
            const item = cart.find(i => i.id === id);
            if (!item) return;
            item.quantity += delta;
            if (item.quantity <= 0) {
                cart = cart.filter(i => i.id !== id);
            }
            saveCart();
            renderCartItems();
        }

        function updateCartUI() {
            const totalQty = cart.reduce((sum, item) => sum + item.quantity, 0);
            cartCountSpan.textContent = totalQty;
            const totalPrice = cart.reduce((sum, item) => sum + (item.priceCents * item.quantity), 0);
            cartTotalEl.textContent = `Total: $${(totalPrice / 100).toFixed(2)}`;
        }

        function renderCartItems() {
            if (cart.length === 0) {
                cartItemsContainer.innerHTML = `<p style="color:#64748b; padding:20px 0;">Your cart is empty.</p>`;
                return;
            }
            let html = '';
            cart.forEach(item => {
                const price = (item.priceCents / 100).toFixed(2);
                html += `
                <div class="cart-item">
                    <img src="${item.image}" alt="${item.name}">
                    <div class="cart-item-info">
                        <div class="cart-item-title">${item.name}</div>
                        <div class="cart-item-price">$${price}</div>
                        <div class="cart-item-actions">
                            <button class="qty-btn" data-id="${item.id}" data-action="decr">−</button>
                            <span>${item.quantity}</span>
                            <button class="qty-btn" data-id="${item.id}" data-action="incr">+</button>
                            <button class="remove-item" data-id="${item.id}"><i class="fas fa-trash"></i></button>
                        </div>
                    </div>
                </div>`;
            });
            cartItemsContainer.innerHTML = html;
            
            // Attach events inside cart
            cartItemsContainer.querySelectorAll('.qty-btn').forEach(btn => {
                btn.addEventListener('click', (e) => {
                    const id = btn.dataset.id;
                    const action = btn.dataset.action;
                    updateQuantity(id, action === 'incr' ? 1 : -1);
                });
            });
            cartItemsContainer.querySelectorAll('.remove-item').forEach(btn => {
                btn.addEventListener('click', () => removeFromCart(btn.dataset.id));
            });
            updateCartUI();
        }

        function clearCart() {
            cart = [];
            saveCart();
            renderCartItems();
        }

        // ---------- EVENT LISTENERS ----------
        function initEvents() {
            // Search
            function performSearch() {
                searchTerm = searchInput.value;
                currentPage = 1;
                applyFiltersAndSort();
            }
            searchBtn.addEventListener('click', performSearch);
            searchInput.addEventListener('keyup', (e) => { if(e.key === 'Enter') performSearch(); });

            // Sort
            sortSelect.addEventListener('change', (e) => {
                currentSort = e.target.value;
                currentPage = 1;
                applyFiltersAndSort();
            });

            // Clear filters
            clearFiltersBtn.addEventListener('click', () => {
                searchInput.value = '';
                searchTerm = '';
                currentCategory = 'All';
                currentSort = 'default';
                sortSelect.value = 'default';
                document.querySelectorAll('.cat-btn').forEach(b => {
                    b.classList.remove('active');
                    if (b.dataset.category === 'All') b.classList.add('active');
                });
                currentPage = 1;
                applyFiltersAndSort();
            });

            // Cart drawer toggle
            function openCart() {
                cartDrawer.classList.add('open');
                overlay.classList.add('show');
                renderCartItems();
            }
            function closeCartDrawer() {
                cartDrawer.classList.remove('open');
                overlay.classList.remove('show');
            }
            cartToggle.addEventListener('click', openCart);
            closeCart.addEventListener('click', closeCartDrawer);
            overlay.addEventListener('click', closeCartDrawer);

            clearCartBtn.addEventListener('click', clearCart);
            document.getElementById('checkout-btn').addEventListener('click', ()=>{
                if(cart.length===0) alert('Cart is empty');
                else alert('✨ Checkout simulation — thank you!');
            });
        }

        // Bootstrap
        function init() {
            loadCartFromStorage();
            fetchProducts();
            initEvents();
        }

        init();
    })();