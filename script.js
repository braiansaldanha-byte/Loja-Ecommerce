        let products = [];
        let displayedProducts = 0;
        const productsPerPage = 9;
        let cart = [];

        window.onload = function() {
            loadProducts();
            getLocation();
            createChart();
        };

        async function loadProducts() {
            try {
                const response = await fetch('https://dummyjson.com/products/category/laptops');
                const data1 = await response.json();
                
                const response2 = await fetch('https://dummyjson.com/products/category/smartphones');
                const data2 = await response2.json();
                
                products = [...data1.products, ...data2.products];
                displayProducts();
            } catch (error) {
                console.error('Erro ao carregar produtos:', error);
                document.getElementById('products-grid').innerHTML = 
                    '<p style="color: white; text-align: center;">Erro ao carregar produtos. Tente novamente.</p>';
            }
        }

        function displayProducts() {
            const grid = document.getElementById('products-grid');
            const endIndex = Math.min(displayedProducts + productsPerPage, products.length);
            
            for (let i = displayedProducts; i < endIndex; i++) {
                const product = products[i];
                const card = document.createElement('div');
                card.className = 'product-card';
                card.innerHTML = `
                    <img src="${product.thumbnail}" alt="${product.title}" class="product-image">
                    <div class="product-info">
                        <h3 class="product-title">${product.title}</h3>
                        <p class="product-description">${product.description}</p>
                        <div class="product-price">R$ ${(product.price * 5.5).toFixed(2)}</div>
                        <div class="product-rating">⭐ ${product.rating}/5</div>
                        <button class="btn-comprar" onclick="addToCart(${product.id})">
                            Adicionar ao Carrinho
                        </button>
                    </div>
                `;
                grid.appendChild(card);
            }
            
            displayedProducts = endIndex;
            
            if (displayedProducts >= products.length) {
                document.getElementById('load-more-btn').style.display = 'none';
            }
        }

        function loadMoreProducts() {
            displayProducts();
        }

        function addToCart(productId) {
            const product = products.find(p => p.id === productId);
            if (product) {
                cart.push(product);
                updateCartCount();
                showNotification('Produto adicionado ao carrinho! 🛒');
            }
        }

        function updateCartCount() {
            document.getElementById('cart-count').textContent = cart.length;
        }

        function toggleCart() {
            const modal = document.getElementById('cart-modal');
            modal.classList.add('active');
            displayCart();
        }

        function displayCart() {
            const cartItems = document.getElementById('cart-items');
            const cartTotal = document.getElementById('cart-total');
            
            if (cart.length === 0) {
                cartItems.innerHTML = '<div class="empty-cart">Seu carrinho está vazio 😢</div>';
                cartTotal.innerHTML = '';
                return;
            }
            
            let total = 0;
            cartItems.innerHTML = '';
            
            cart.forEach((product, index) => {
                const price = product.price * 5.5;
                total += price;
                
                const item = document.createElement('div');
                item.className = 'cart-item';
                item.innerHTML = `
                    <img src="${product.thumbnail}" alt="${product.title}">
                    <div class="cart-item-info">
                        <div class="cart-item-title">${product.title}</div>
                        <div class="cart-item-price">R$ ${price.toFixed(2)}</div>
                    </div>
                    <button class="cart-item-remove" onclick="removeFromCart(${index})">Remover</button>
                `;
                cartItems.appendChild(item);
            });
            
            cartTotal.innerHTML = `Total: R$ ${total.toFixed(2)}`;
        }

        function removeFromCart(index) {
            cart.splice(index, 1);
            updateCartCount();
            displayCart();
        }

        function checkoutCart() {
            if (cart.length === 0) return;
            
            const total = cart.reduce((sum, p) => sum + (p.price * 5.5), 0);
            
            closeModal('cart-modal');
            openPurchaseModal({
                title: 'Compra Total',
                price: total.toFixed(2),
                items: cart.length
            });
        }

        function openPurchaseModal(product) {
            const modal = document.getElementById('purchase-modal');
            const details = document.getElementById('purchase-details');
            
            if (product.items) {
                details.innerHTML = `
                    <p><strong>Itens:</strong> ${product.items} produto(s)</p>
                    <p><strong>Total:</strong> R$ ${product.price}</p>
                `;
            } else {
                details.innerHTML = `
                    <p><strong>Produto:</strong> ${product.title}</p>
                    <p><strong>Preço:</strong> R$ ${product.price}</p>
                `;
            }
            
            document.getElementById('qrcode').innerHTML = '';
            new QRCode(document.getElementById('qrcode'), {
                text: `PIX:${product.price}:TechStore:${Date.now()}`,
                width: 200,
                height: 200
            });
            
            modal.classList.add('active');
        }

        function closeModal(modalId) {
            document.getElementById(modalId).classList.remove('active');
        }

        function getLocation() {
            const locationText = document.getElementById('location-text');
            
            if (navigator.geolocation) {
                navigator.geolocation.getCurrentPosition(
                    (position) => {
                        const lat = position.coords.latitude;
                        const lon = position.coords.longitude;

                        reverseGeocode(lat, lon)
                            .then(addressString => {
                                locationText.innerHTML = `📍 ${addressString}<br>Entrega disponível na sua região!`;
                            })
                            .catch(err => {
                                console.error('Reverse geocoding falhou:', err);
                                locationText.innerHTML = `📍 Lat: ${lat.toFixed(4)}, Lon: ${lon.toFixed(4)}<br>Entrega disponível na sua região!`;
                            });
                    },
                    () => {
                        locationText.textContent = 'Não foi possível obter sua localização. Entrega disponível em todo Brasil!';
                    }
                );
            } else {
                locationText.textContent = 'Geolocalização não suportada. Entrega disponível em todo Brasil!';
            }
        }

        async function reverseGeocode(lat, lon) {
            const url = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${encodeURIComponent(lat)}&lon=${encodeURIComponent(lon)}&addressdetails=1`;

            const resp = await fetch(url, {
                headers: {
                    'Accept': 'application/json'
                }
            });

            if (!resp.ok) throw new Error(`HTTP ${resp.status}`);

            const data = await resp.json();
            const addr = data.address || {};

            const road = addr.road || addr.pedestrian || addr.cycleway || addr.footway || addr.residential || '';
            const house = addr.house_number ? addr.house_number : '';
            const neighbourhood = addr.neighbourhood || addr.suburb || '';
            const city = addr.city || addr.town || addr.village || addr.county || '';
            const state = addr.state || '';
            const country = addr.country || '';

            const parts = [];
            const streetFull = [house, road].filter(Boolean).join(' ').trim();
            if (streetFull) parts.push(streetFull);
            if (neighbourhood) parts.push(neighbourhood);
            if (city) parts.push(city);
            if (state) parts.push(state);
            if (country) parts.push(country);

            if (parts.length === 0) {
                throw new Error('Endereço não encontrado');
            }

            return parts.join(', ');
        }

        function createChart() {
            const ctx = document.getElementById('salesChart').getContext('2d');
            new Chart(ctx, {
                type: 'bar',
                data: {
                    labels: ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun'],
                    datasets: [{
                        label: 'Vendas (R$ mil)',
                        data: [120, 190, 150, 220, 280, 350],
                        backgroundColor: [
                            'rgba(102, 126, 234, 0.8)',
                            'rgba(118, 75, 162, 0.8)',
                            'rgba(0, 212, 255, 0.8)',
                            'rgba(255, 165, 2, 0.8)',
                            'rgba(255, 71, 87, 0.8)',
                            'rgba(46, 213, 115, 0.8)'
                        ],
                        borderColor: [
                            'rgba(102, 126, 234, 1)',
                            'rgba(118, 75, 162, 1)',
                            'rgba(0, 212, 255, 1)',
                            'rgba(255, 165, 2, 1)',
                            'rgba(255, 71, 87, 1)',
                            'rgba(46, 213, 115, 1)'
                        ],
                        borderWidth: 2
                    }]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: true,
                    plugins: {
                        legend: {
                            display: true,
                            position: 'top'
                        }
                    },
                    scales: {
                        y: {
                            beginAtZero: true
                        }
                    }
                }
            });
        }

        function showNotification(message) {
            alert(message);
        }

        window.onclick = function(event) {
            if (event.target.classList.contains('modal')) {
                event.target.classList.remove('active');
            }
        };
