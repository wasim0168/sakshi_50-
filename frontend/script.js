    // Initialize map
    const map = L.map('map').setView([20.5937, 78.9629], 5); // Center on India
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; OpenStreetMap contributors'
    }).addTo(map);

    // Chart variables
    let priceChart = null;
    let currentLocation = '';
    let currentFormData = null;

    // Conversion rate
    const USD_TO_INR_RATE = 83.5;

    // Function to safely get element by ID
    function getElement(id) {
        const element = document.getElementById(id);
        if (!element) {
            console.error(`Element with ID '${id}' not found`);
        }
        return element;
    }

    // Function to convert USD to INR
    function usdToInr(usdAmount) {
        return Math.round(usdAmount * USD_TO_INR_RATE);
    }

    // Function to format INR amount
    function formatInr(amount) {
        return new Intl.NumberFormat('en-IN', {
            style: 'currency',
            currency: 'INR',
            maximumFractionDigits: 0
        }).format(amount);
    }

    // Function to safely toggle element visibility
    function toggleElementVisibility(id, isVisible) {
        const element = getElement(id);
        if (element) {
            if (isVisible) {
                element.classList.remove('hidden');
            } else {
                element.classList.add('hidden');
            }
        }
    }

    // Function to safely set element text
    function setElementText(id, text) {
        const element = getElement(id);
        if (element) {
            element.textContent = text;
        }
    }

    // Tab functionality
    document.querySelectorAll('.tab-button').forEach(button => {
        button.addEventListener('click', () => {
            // Remove active class from all buttons and panes
            document.querySelectorAll('.tab-button').forEach(btn => btn.classList.remove('active'));
            document.querySelectorAll('.tab-pane').forEach(pane => pane.classList.remove('active'));
            
            // Add active class to clicked button and corresponding pane
            button.classList.add('active');
            const tabId = `${button.dataset.tab}-tab`;
            const tabPane = getElement(tabId);
            if (tabPane) {
                tabPane.classList.add('active');
            }
            
            // Load data for the tab if needed
            if (button.dataset.tab === 'charts') {
                loadCharts();
            } else if (button.dataset.tab === 'developers') {
                loadDevelopers();
            }
        });
    });

    // Form submission
    const predictionForm = getElement('prediction-form');
    if (predictionForm) {
        predictionForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            
            const formData = new FormData(e.target);
            currentFormData = Object.fromEntries(formData.entries());
            currentLocation = currentFormData.location;
            
            // Validate form data
            if (!currentLocation || !currentFormData.area || !currentFormData.bedrooms || 
                !currentFormData.bathrooms || !currentFormData.age) {
                alert('Please fill all the fields');
                return;
            }
            
            // Show loading indicator
            toggleElementVisibility('loading-indicator', true);
            toggleElementVisibility('prediction-result', false);
            toggleElementVisibility('map-result', false);
            
            // Disable predict button
            const predictBtn = getElement('predict-btn');
            if (predictBtn) {
                predictBtn.disabled = true;
                predictBtn.textContent = 'Processing...';
            }
            
            try {
                // Simulate 5-second delay for data loading
                await new Promise(resolve => setTimeout(resolve, 5000));
                
                const response = await fetch('http://localhost:5000/predict', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify(currentFormData)
                });
                
                const result = await response.json();
                
                if (result.error) {
                    alert(`Error: ${result.error}`);
                    if (result.error.includes('train')) {
                        // Offer to train the model
                        if (confirm('Model needs to be trained. Would you like to train it now?')) {
                            await retrainModel();
                            // Retry prediction after training
                            await submitFormData(currentFormData);
                        }
                    }
                } else {
                    // Convert USD to INR
                    const priceInr = usdToInr(result.prediction);
                    
                    // Show prediction result
                    setElementText('predicted-price', formatInr(priceInr));
                    toggleElementVisibility('prediction-result', true);
                    
                    // Show result below map
                    setElementText('map-price', formatInr(priceInr));
                    setElementText('map-location', currentFormData.location);
                    setElementText('map-details', 
                        `${currentFormData.area} sq ft, ${currentFormData.bedrooms} bed, ${currentFormData.bathrooms} bath`);
                    toggleElementVisibility('map-result', true);
                    
                    // Update map marker with INR price
                    updateMapMarker(currentFormData.location, priceInr, formatInr(priceInr));
                    
                    // Update charts if we're on the charts tab
                    const chartsTab = getElement('charts-tab');
                    if (chartsTab && chartsTab.classList.contains('active')) {
                        loadCharts();
                    }
                }
            } catch (error) {
                alert('Failed to get prediction. Please try again.');
                console.error(error);
            } finally {
                // Hide loading indicator and enable button
                toggleElementVisibility('loading-indicator', false);
                if (predictBtn) {
                    predictBtn.disabled = false;
                    predictBtn.textContent = 'Predict Price';
                }
            }
        });
    }

    // Chart type and time range change handlers
    const chartTypeSelect = getElement('chart-type');
    if (chartTypeSelect) {
        chartTypeSelect.addEventListener('change', loadCharts);
    }

    const timeRangeSelect = getElement('time-range');
    if (timeRangeSelect) {
        timeRangeSelect.addEventListener('change', loadCharts);
    }

    // Location change handler
    const locationSelect = getElement('location');
    if (locationSelect) {
        locationSelect.addEventListener('change', function() {
            currentLocation = this.value;
            const chartsTab = getElement('charts-tab');
            if (chartsTab && chartsTab.classList.contains('active')) {
                loadCharts();
            }
        });
    }

    // Helper function to submit form data
    async function submitFormData(data) {
        try {
            const response = await fetch('http://localhost:5000/predict', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(data)
            });
            
            const result = await response.json();
            
            if (result.error) {
                alert(`Error: ${result.error}`);
            } else {
                // Convert USD to INR
                const priceInr = usdToInr(result.prediction);
                
                setElementText('predicted-price', formatInr(priceInr));
                toggleElementVisibility('prediction-result', true);
                
                // Update map marker with INR price
                updateMapMarker(data.location, priceInr, formatInr(priceInr));
            }
        } catch (error) {
            alert('Failed to get prediction. Please try again.');
            console.error(error);
        }
    }

    // Retrain model
    async function retrainModel() {
        try {
            const response = await fetch('http://localhost:5000/retrain', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                }
            });
            
            const result = await response.json();
            
            if (result.error) {
                alert(`Error retraining model: ${result.error}`);
            } else {
                alert('Model retrained successfully!');
            }
        } catch (error) {
            alert('Failed to retrain model.');
            console.error(error);
        }
    }

    // Update map marker
    function updateMapMarker(location, price, formattedPrice) {
    // Remove previous marker if exists
    if (currentMarker) {
        map.removeLayer(currentMarker);
    }

    // Geocode location
    fetch(`https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(location + ', India')}`)
        .then(response => response.json())
        .then(data => {
            if (data.length > 0) {
                const lat = parseFloat(data[0].lat);
                const lon = parseFloat(data[0].lon);

                // Custom house icon
                const houseIcon = L.icon({
                    iconUrl: 'https://cdn-icons-png.flaticon.com/512/25/25613.png',
                    iconSize: [30, 30],
                    iconAnchor: [15, 30],
                    popupAnchor: [0, -30]
                });

                // Create marker and save reference
                currentMarker = L.marker([lat, lon], { icon: houseIcon })
                    .addTo(map)
                    .bindPopup(`
                        <div style="text-align: center;">
                            <h3 style="margin: 5px 0; color: #2c3e50;">${location}</h3>
                            <p style="margin: 5px 0; font-weight: bold; color: #27ae60;">${formattedPrice}</p>
                            <p style="margin: 5px 0; color: #7f8c8d;">
                                ${currentFormData.area} sq ft, ${currentFormData.bedrooms} bed, ${currentFormData.bathrooms} bath
                            </p>
                        </div>
                    `)
                    .openPopup();

                map.setView([lat, lon], 13);
            } else {
                console.error("No geocoding result for:", location);
            }
        })
        .catch(error => {
            console.error('Geocoding error:', error);
        });
}


    // Load charts
    async function loadCharts() {
        const location = currentLocation || (locationSelect ? locationSelect.value : '') || 'Downtown';
        const chartType = chartTypeSelect ? chartTypeSelect.value : 'price_trend';
        const timeRange = timeRangeSelect ? timeRangeSelect.value : 6;
        
        if (!location) {
            alert('Please select a location first');
            return;
        }
        
        try {
            // Show loading state for charts
            const chartCanvas = getElement('price-chart');
            if (chartCanvas) {
                chartCanvas.style.display = 'none';
            }
            setElementText('chart-title', 'Loading chart data...');
            
            const response = await fetch(`http://localhost:5000/charts/${location}?chart_type=${chartType}&time_range=${timeRange}`);
            const data = await response.json();
            
            if (data.error) {
                console.error('Error loading charts:', data.error);
                setElementText('chart-title', 'Error loading chart data');
                return;
            }
            
            // Update chart title based on type
            switch(chartType) {
                case 'price_trend':
                    setElementText('chart-title', `Price Trend for ${location}`);
                    break;
                case 'price_comparison':
                    setElementText('chart-title', 'Price Comparison by Location');
                    break;
                case 'feature_impact':
                    setElementText('chart-title', 'Feature Impact on Price');
                    break;
                case 'market_analysis':
                    setElementText('chart-title', 'Market Analysis');
                    break;
            }
            
            // Update statistics - convert USD to INR
            if (data.stats) {
                const avgPriceInr = usdToInr(data.stats.avg_price);
                setElementText('avg-price', formatInr(avgPriceInr));
                setElementText('price-change', `${data.stats.price_change > 0 ? '+' : ''}${data.stats.price_change}%`);
                
                const priceChangeElement = getElement('price-change');
                if (priceChangeElement) {
                    priceChangeElement.style.color = data.stats.price_change >= 0 ? 'green' : 'red';
                }
                
                setElementText('transactions', data.stats.transactions);
            }
            
            // Convert chart values from USD to INR if needed
            if (data.values && chartType !== 'feature_impact' && chartType !== 'market_analysis') {
                data.values = data.values.map(value => usdToInr(value));
            }
            
            // Render the chart
            renderChart(data, chartType);
            
            // Show chart canvas
            if (chartCanvas) {
                chartCanvas.style.display = 'block';
            }
        } catch (error) {
            console.error('Failed to load charts:', error);
            setElementText('chart-title', 'Error loading chart data');
        }
    }

    // Render chart based on type
    function renderChart(data, chartType) {
        const chartCanvas = getElement('price-chart');
        if (!chartCanvas) return;
        
        const ctx = chartCanvas.getContext('2d');
        
        // Destroy previous chart if it exists
        if (priceChart) {
            priceChart.destroy();
        }
        
        let chartConfig;
        
        switch(chartType) {
            case 'price_trend':
                chartConfig = getPriceTrendConfig(data);
                break;
            case 'price_comparison':
                chartConfig = getPriceComparisonConfig(data);
                break;
            case 'feature_impact':
                chartConfig = getFeatureImpactConfig(data);
                break;
            case 'market_analysis':
                chartConfig = getMarketAnalysisConfig(data);
                break;
        }
        
        priceChart = new Chart(ctx, chartConfig);
    }

    // Chart configuration for price trend
    function getPriceTrendConfig(data) {
        return {
            type: 'line',
            data: {
                labels: data.labels || [],
                datasets: [{
                    label: 'Price Trend (₹)',
                    data: data.values || [],
                    borderColor: 'rgb(75, 192, 192)',
                    backgroundColor: 'rgba(75, 192, 192, 0.1)',
                    tension: 0.1,
                    fill: true,
                    pointBackgroundColor: 'rgb(75, 192, 192)',
                    pointBorderColor: '#fff',
                    pointHoverBackgroundColor: '#fff',
                    pointHoverBorderColor: 'rgb(75, 192, 192)'
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    title: {
                        display: true,
                        text: 'Price Trend Over Time',
                        font: {
                            size: 16
                        }
                    },
                    tooltip: {
                        callbacks: {
                            label: function(context) {
                                return `Price: ${formatInr(context.raw)}`;
                            }
                        }
                    }
                },
                scales: {
                    y: {
                        beginAtZero: false,
                        title: {
                            display: true,
                            text: 'Price (₹)'
                        },
                        ticks: {
                            callback: function(value) {
                                if (value >= 10000000) {
                                    return '₹' + (value / 10000000).toFixed(1) + 'Cr';
                                } else if (value >= 100000) {
                                    return '₹' + (value / 100000).toFixed(1) + 'L';
                                } else {
                                    return '₹' + value;
                                }
                            }
                        }
                    },
                    x: {
                        title: {
                            display: true,
                            text: 'Time Period'
                        }
                    }
                }
            }
        };
    }

    // Chart configuration for price comparison
    function getPriceComparisonConfig(data) {
        return {
            type: 'bar',
            data: {
                labels: data.labels || [],
                datasets: [{
                    label: 'Average Price (₹)',
                    data: data.values || [],
                    backgroundColor: [
                        'rgba(255, 99, 132, 0.7)',
                        'rgba(54, 162, 235, 0.7)',
                        'rgba(255, 206, 86, 0.7)',
                        'rgba(75, 192, 192, 0.7)',
                        'rgba(153, 102, 255, 0.7)'
                    ],
                    borderColor: [
                        'rgba(255, 99, 132, 1)',
                        'rgba(54, 162, 235, 1)',
                        'rgba(255, 206, 86, 1)',
                        'rgba(75, 192, 192, 1)',
                        'rgba(153, 102, 255, 1)'
                    ],
                    borderWidth: 1
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    title: {
                        display: true,
                        text: 'Price Comparison by Location',
                        font: {
                            size: 16
                        }
                    },
                    tooltip: {
                        callbacks: {
                            label: function(context) {
                                return `Average Price: ${formatInr(context.raw)}`;
                            }
                        }
                    }
                },
                scales: {
                    y: {
                        beginAtZero: false,
                        title: {
                            display: true,
                            text: 'Price (₹)'
                        },
                        ticks: {
                            callback: function(value) {
                                if (value >= 10000000) {
                                    return '₹' + (value / 10000000).toFixed(1) + 'Cr';
                                } else if (value >= 100000) {
                                    return '₹' + (value / 100000).toFixed(1) + 'L';
                                } else {
                                    return '₹' + value;
                                }
                            }
                        }
                    }
                }
            }
        };
    }

    // Chart configuration for feature impact
    function getFeatureImpactConfig(data) {
        return {
            type: 'radar',
            data: {
                labels: data.labels || [],
                datasets: [{
                    label: 'Feature Impact (%)',
                    data: data.values || [],
                    backgroundColor: 'rgba(255, 99, 132, 0.2)',
                    borderColor: 'rgba(255, 99, 132, 1)',
                    pointBackgroundColor: 'rgba(255, 99, 132, 1)',
                    pointBorderColor: '#fff',
                    pointHoverBackgroundColor: '#fff',
                    pointHoverBorderColor: 'rgba(255, 99, 132, 1)'
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    title: {
                        display: true,
                        text: 'Feature Impact on Price',
                        font: {
                            size: 16
                        }
                    }
                },
                scales: {
                    r: {
                        angleLines: {
                            display: true
                        },
                        suggestedMin: 0,
                        suggestedMax: 100,
                        ticks: {
                            callback: function(value) {
                                return value + '%';
                            }
                        }
                    }
                }
            }
        };
    }

    // Chart configuration for market analysis
    function getMarketAnalysisConfig(data) {
        return {
            type: 'pie',
            data: {
                labels: data.labels || [],
                datasets: [{
                    data: data.values || [],
                    backgroundColor: [
                        'rgba(255, 99, 132, 0.7)',
                        'rgba(54, 162, 235, 0.7)',
                        'rgba(255, 206, 86, 0.7)',
                        'rgba(75, 192, 192, 0.7)',
                        'rgba(153, 102, 255, 0.7)'
                    ],
                    borderWidth: 1,
                    hoverOffset: 12
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    title: {
                        display: true,
                        text: 'Market Analysis',
                        font: {
                            size: 16
                        }
                    },
                    tooltip: {
                        callbacks: {
                            label: function(context) {
                                return `${context.label}: ${context.raw}%`;
                            }
                        }
                    }
                }
            }
        };
    }

    // Load developers
    async function loadDevelopers() {
        const location = currentLocation || (locationSelect ? locationSelect.value : '') || 'Downtown';
        
        try {
            const response = await fetch(`http://localhost:5000/developers/${location}`);
            const data = await response.json();
            
            if (data.error) {
                console.error('Error loading developers:', data.error);
                return;
            }
            
            const developersList = getElement('developers-list');
            if (!developersList) return;
            
            developersList.innerHTML = '';
            
            if (data.developers.length === 0) {
                developersList.innerHTML = '<p>No developers found for this location.</p>';
                return;
            }
            
            data.developers.forEach(developer => {
                const card = document.createElement('div');
                card.className = 'developer-card';
                card.innerHTML = `
                    <h4>${developer.name}</h4>
                    <p>Phone: ${developer.phone}</p>
                    ${developer.email ? `<p>Email: ${developer.email}</p>` : ''}
                    ${developer.website ? `<p>Website: <a href="${developer.website}" target="_blank">${developer.website}</a></p>` : ''}
                `;
                developersList.appendChild(card);
            });
        } catch (error) {
            console.error('Failed to load developers:', error);
        }
    }

    // Initialize when DOM is loaded
    document.addEventListener('DOMContentLoaded', function() {
        // Add Indian cities to the location dropdown
        const locationSelect = getElement('location');
        if (locationSelect) {
            const indianCities = [
                'Mumbai', 'Delhi', 'Bangalore', 'Hyderabad', 'Ahmedabad',
                'Chennai', 'Kolkata', 'Surat', 'Pune', 'Jaipur',
                'Lucknow', 'Kanpur', 'Nagpur', 'Indore', 'Thane'
            ];
            
            indianCities.forEach(city => {
                const option = document.createElement('option');
                option.value = city;
                option.textContent = city;
                locationSelect.appendChild(option);
            });
            
            locationSelect.addEventListener('change', function() {
                currentLocation = this.value;
                const chartsTab = getElement('charts-tab');
                if (chartsTab && chartsTab.classList.contains('active')) {
                    loadCharts();
                }
            });
        }
        
        // Load charts if charts tab is active and location is selected
        const chartsTab = getElement('charts-tab');
        if (chartsTab && chartsTab.classList.contains('active') && currentLocation) {
            loadCharts();
        }
    });

    // login form

    // Login System
    class AuthSystem {
        constructor() {
            this.currentUser = null;
            this.isAdmin = false;
            this.init();
        }

        init() {
            // Check if user is already logged in
            const savedUser = localStorage.getItem('currentUser');
            const savedAdmin = localStorage.getItem('isAdmin');
            
            if (savedUser) {
                this.currentUser = JSON.parse(savedUser);
                this.isAdmin = savedAdmin === 'true';
                this.showApp();
            } else {
                this.showLogin();
            }

            this.setupEventListeners();
        }

        setupEventListeners() {
            // Login tabs
            document.querySelectorAll('.tab-btn').forEach(btn => {
                btn.addEventListener('click', (e) => {
                    document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
                    document.querySelectorAll('.login-form').forEach(f => f.classList.remove('active'));
                    
                    e.target.classList.add('active');
                    document.getElementById(e.target.dataset.tab + '-form').classList.add('active');
                });
            });

            // Form submissions
            document.getElementById('user-login-form').addEventListener('submit', (e) => this.handleLogin(e, false));
            document.getElementById('admin-login-form').addEventListener('submit', (e) => this.handleLogin(e, true));
            document.getElementById('register-form').addEventListener('submit', (e) => this.handleRegister(e));
            
            // Form toggles
            document.getElementById('show-register').addEventListener('click', (e) => {
                e.preventDefault();
                this.showForm('register-form');
            });
            
            document.getElementById('show-login').addEventListener('click', (e) => {
                e.preventDefault();
                this.showForm('user-login-form');
            });

            // Logout
            document.getElementById('logout-btn').addEventListener('click', (e) => {
                e.preventDefault();
                this.logout();
            });

            // Password visibility toggle
            document.querySelectorAll('.toggle-password').forEach(icon => {
                icon.addEventListener('click', function() {
                    const input = this.previousElementSibling;
                    if (input.type === 'password') {
                        input.type = 'text';
                        this.classList.remove('fa-eye');
                        this.classList.add('fa-eye-slash');
                    } else {
                        input.type = 'password';
                        this.classList.remove('fa-eye-slash');
                        this.classList.add('fa-eye');
                    }
                });
            });
        }

        showForm(formId) {
            document.querySelectorAll('.login-form').forEach(f => f.classList.remove('active'));
            document.getElementById(formId).classList.add('active');
        }

        handleLogin(e, isAdmin) {
            e.preventDefault();
            
            const form = e.target;
            const username = isAdmin ? 
                document.getElementById('admin-username').value : 
                document.getElementById('username').value;
            const password = isAdmin ? 
                document.getElementById('admin-password').value : 
                document.getElementById('password').value;
            
            // Simple validation
            if (!username || !password) {
                this.showError('Please fill in all fields');
                return;
            }

            // Admin login
            if (isAdmin) {
                const secret = document.getElementById('admin-secret').value;
                if (username === 'admin' && password === 'admin123' && secret === 'SECRET123') {
                    this.currentUser = { username: 'Administrator', role: 'admin' };
                    this.isAdmin = true;
                    this.saveToStorage();
                    this.showApp();
                    this.logActivity('Admin logged in');
                } else {
                    this.showError('Invalid admin credentials');
                }
                return;
            }

            // User login - check against registered users
            const users = JSON.parse(localStorage.getItem('users') || '[]');
            const user = users.find(u => u.username === username && u.password === password);
            
            if (user) {
                this.currentUser = { username: user.username, email: user.email };
                this.isAdmin = false;
                this.saveToStorage();
                this.showApp();
                this.logActivity('User logged in');
            } else {
                this.showError('Invalid username or password');
            }
        }

        handleRegister(e) {
            e.preventDefault();
            
            const username = document.getElementById('register-username').value;
            const email = document.getElementById('register-email').value;
            const password = document.getElementById('register-password').value;
            const confirmPassword = document.getElementById('confirm-password').value;
            
            // Validation
            if (!username || !email || !password || !confirmPassword) {
                this.showError('Please fill in all fields');
                return;
            }
            
            if (password !== confirmPassword) {
                this.showError('Passwords do not match');
                return;
            }
            
            if (password.length < 6) {
                this.showError('Password must be at least 6 characters');
                return;
            }

            // Save user
            const users = JSON.parse(localStorage.getItem('users') || '[]');
            
            // Check if username already exists
            if (users.some(u => u.username === username)) {
                this.showError('Username already exists');
                return;
            }
            
            // Check if email already exists
            if (users.some(u => u.email === email)) {
                this.showError('Email already registered');
                return;
            }
            
            // Add new user
            users.push({ username, email, password });
            localStorage.setItem('users', JSON.stringify(users));
            
            // Auto login
            this.currentUser = { username, email };
            this.isAdmin = false;
            this.saveToStorage();
            this.showApp();
            this.logActivity('New user registered');
            
            // Show success message
            this.showError('Registration successful!', 'success');
        }

        showError(message, type = 'error') {
            // Remove any existing messages
            const existingAlert = document.querySelector('.alert-message');
            if (existingAlert) {
                existingAlert.remove();
            }
            
            // Create new message
            const alert = document.createElement('div');
            alert.className = `alert-message ${type}`;
            alert.textContent = message;
            alert.style.cssText = `
                position: fixed;
                top: 20px;
                right: 20px;
                padding: 15px 20px;
                border-radius: 8px;
                color: white;
                font-weight: 500;
                z-index: 10000;
                animation: slideInRight 0.3s ease;
                max-width: 300px;
            `;
            
            if (type === 'error') {
                alert.style.background = '#ff4757';
            } else {
                alert.style.background = '#2ed573';
            }
            
            document.body.appendChild(alert);
            
            // Remove after 3 seconds
            setTimeout(() => {
                alert.style.animation = 'slideOutRight 0.3s ease';
                setTimeout(() => alert.remove(), 300);
            }, 3000);
        }

        saveToStorage() {
            if (this.currentUser) {
                localStorage.setItem('currentUser', JSON.stringify(this.currentUser));
                localStorage.setItem('isAdmin', this.isAdmin);
            }
        }

        showApp() {
            document.getElementById('login-overlay').classList.add('hidden');
            document.getElementById('main-app').classList.remove('hidden');
            
            // Update UI based on user role
            document.getElementById('user-display-name').textContent = this.currentUser.username;
            
            if (this.isAdmin) {
                document.querySelectorAll('.admin-only').forEach(el => el.classList.remove('hidden'));
                this.showAdminSection();
            } else {
                document.querySelectorAll('.admin-only').forEach(el => el.classList.add('hidden'));
            }
            
            // Load user data
            this.loadUserData();
        }

        showLogin() {
            document.getElementById('login-overlay').classList.remove('hidden');
            document.getElementById('main-app').classList.add('hidden');
        }

        logout() {
            this.logActivity('User logged out');
            this.currentUser = null;
            this.isAdmin = false;
            localStorage.removeItem('currentUser');
            localStorage.removeItem('isAdmin');
            this.showLogin();
        }

        logActivity(action) {
            const activities = JSON.parse(localStorage.getItem('userActivities') || '[]');
            activities.unshift({
                user: this.currentUser.username,
                action,
                timestamp: new Date().toISOString()
            });
            
            // Keep only last 50 activities
            if (activities.length > 50) {
                activities.pop();
            }
            
            localStorage.setItem('userActivities', JSON.stringify(activities));
        }

        loadUserData() {
            // Update dashboard stats
            const activities = JSON.parse(localStorage.getItem('userActivities') || '[]');
            const userActivities = activities.filter(a => a.user === this.currentUser.username);
            
            document.getElementById('properties-viewed').textContent = 
                userActivities.filter(a => a.action.includes('viewed property')).length;
            
            document.getElementById('predictions-made').textContent = 
                userActivities.filter(a => a.action.includes('prediction')).length;
            
            // Load recent activities
            const activityList = document.getElementById('activity-list');
            const recentActivities = userActivities.slice(0, 5);
            
            if (recentActivities.length === 0) {
                activityList.innerHTML = '<p>No recent activity</p>';
            } else {
                activityList.innerHTML = recentActivities.map(activity => `
                    <div class="activity-item">
                        <p>${activity.action}</p>
                        <small>${new Date(activity.timestamp).toLocaleString()}</small>
                    </div>
                `).join('');
            }
        }

        showAdminSection() {
            // Load users for admin
            const users = JSON.parse(localStorage.getItem('users') || '[]');
            const activities = JSON.parse(localStorage.getItem('userActivities') || '[]');
            
            document.getElementById('total-users').textContent = users.length;
            document.getElementById('active-today').textContent = this.getActiveTodayCount(activities);
            document.getElementById('total-predictions').textContent = 
                activities.filter(a => a.action.includes('prediction')).length;
            
            // Display users
            const userList = document.getElementById('user-list');
            if (users.length === 0) {
                userList.innerHTML = '<p>No users registered</p>';
            } else {
                userList.innerHTML = users.map(user => `
                    <div class="user-item">
                        <div class="user-info">
                            <div class="user-avatar">${user.username.charAt(0).toUpperCase()}</div>
                            <div class="user-details">
                                <h4>${user.username}</h4>
                                <p>${user.email}</p>
                            </div>
                        </div>
                        <span class="user-status status-online">Active</span>
                    </div>
                `).join('');
            }
        }

        getActiveTodayCount(activities) {
            const today = new Date().toDateString();
            const activeUsers = new Set();
            
            activities.forEach(activity => {
                if (new Date(activity.timestamp).toDateString() === today) {
                    activeUsers.add(activity.user);
                }
            });
            
            return activeUsers.size;
        }
    }

    // Initialize the application
    document.addEventListener('DOMContentLoaded', function() {
        // Initialize auth system
        const auth = new AuthSystem();
        
        // Initialize the rest of your application
        // ... (your existing application code) ...
        
        // Add navigation functionality
        document.querySelectorAll('.nav-link').forEach(link => {
            link.addEventListener('click', function(e) {
                e.preventDefault();
                
                // Update active link
                document.querySelectorAll('.nav-link').forEach(l => l.classList.remove('active'));
                this.classList.add('active');
                
                // Show corresponding section
                const sectionId = this.dataset.section + '-section';
                document.querySelectorAll('.app-section').forEach(s => s.classList.add('hidden'));
                document.getElementById(sectionId).classList.remove('hidden');
            });
        });
        
        // Add activity logging for predictions
        const predictionForm = document.getElementById('prediction-form');
        if (predictionForm) {
            predictionForm.addEventListener('submit', function() {
                auth.logActivity('Made a price prediction');
            });
        }
    });