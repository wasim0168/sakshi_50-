// Initialize map
const map = L.map('map').setView([20.5937, 78.9629], 5); // Center on India
L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    attribution: '&copy; OpenStreetMap contributors'
}).addTo(map);

// Chart variables
let priceChart = null;
let currentLocation = '';
let currentFormData = null;
let amenityMarkers = [];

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

// Function to safely set element HTML
function setElementHTML(id, html) {
    const element = getElement(id);
    if (element) {
        element.innerHTML = html;
    }
}

// Indian city coordinates
const cityCoordinates = {
    'Mumbai': [19.0760, 72.8777],
    'Delhi': [28.6139, 77.2090],
    'Bangalore': [12.9716, 77.5946],
    'Hyderabad': [17.3850, 78.4867],
    'Chennai': [13.0827, 80.2707],
    'Kolkata': [22.5726, 88.3639],
    'Pune': [18.5204, 73.8567],
    'Ahmedabad': [23.0225, 72.5714],
    'Surat': [21.1702, 72.8311],
    'Jaipur': [26.9124, 75.7873],
    'Lucknow': [26.8467, 80.9462],
    'Kanpur': [26.4499, 80.3319],
    'Nagpur': [21.1458, 79.0882],
    'Indore': [22.7196, 75.8577],
    'Thane': [19.2183, 72.9781]
};

// Property images for cities
const cityImages = {
    'Mumbai': [
        {url: 'https://images.unsplash.com/photo-1567599668306-0f8c1466c73a?w=400', title: 'Luxury Apartment'},
        {url: 'https://images.unsplash.com/photo-1586023492125-27b2c045efd7?w=400', title: 'Sea View Residence'},
        {url: 'https://images.unsplash.com/photo-1513584684374-8bab748fbf90?w=400', title: 'Modern Villa'}
    ],
    'Delhi': [
        {url: 'https://images.unsplash.com/photo-1560448076-3bd3c36a49ac?w=400', title: 'Spacious Apartment'},
        {url: 'https://images.unsplash.com/photo-1586023492125-27b2c045efd7?w=400', title: 'City Center Home'},
        {url: 'https://images.unsplash.com/photo-1513584684374-8bab748fbf90?w=400', title: 'Luxury Residence'}
    ],
    'Bangalore': [
        {url: 'https://images.unsplash.com/photo-1567599668306-0f8c1466c73a?w=400', title: 'Tech Park View'},
        {url: 'https://images.unsplash.com/photo-1586023492125-27b2c045efd7?w=400', title: 'Garden Apartment'},
        {url: 'https://images.unsplash.com/photo-1513584684374-8bab748fbf90?w=400', title: 'Modern Home'}
    ],
    'Hyderabad': [
        {url: 'https://images.unsplash.com/photo-1567599668306-0f8c1466c73a?w=400', title: 'IT Corridor Residence'},
        {url: 'https://images.unsplash.com/photo-1586023492125-27b2c045efd7?w=400', title: 'City View Apartment'},
        {url: 'https://images.unsplash.com/photo-1513584684374-8bab748fbf90?w=400', title: 'Luxury Villa'}
    ],
    'Chennai': [
        {url: 'https://images.unsplash.com/photo-1567599668306-0f8c1466c73a?w=400', title: 'Beach View Residence'},
        {url: 'https://images.unsplash.com/photo-1586023492125-27b2c045efd7?w=400', title: 'Traditional Home'},
        {url: 'https://images.unsplash.com/photo-1513584684374-8bab748fbf90?w=400', title: 'Modern Apartment'}
    ]
};

// Default images for other cities
const defaultImages = [
    {url: 'https://images.unsplash.com/photo-1567599668306-0f8c1466c73a?w=400', title: 'Modern Apartment'},
    {url: 'https://images.unsplash.com/photo-1586023492125-27b2c045efd7?w=400', title: 'Luxury Residence'},
    {url: 'https://images.unsplash.com/photo-1513584684374-8bab748fbf90?w=400', title: 'Spacious Home'}
];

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
        } else if (button.dataset.tab === 'property') {
            loadPropertyImages();
        }
    });
});

// Amenity checkbox change handler
document.querySelectorAll('input[name="amenity"]').forEach(checkbox => {
    checkbox.addEventListener('change', updateAmenitiesOnMap);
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
        if (!currentLocation || !currentFormData.area || !currentFormData.bhk || 
            !currentFormData.utilities || !currentFormData.age || !currentFormData.furnishing) {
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
                body: JSON.stringify({
                    location: currentFormData.location,
                    area: parseFloat(currentFormData.area),
                    bhk: parseInt(currentFormData.bhk),
                    utilities: currentFormData.utilities,
                    age: parseInt(currentFormData.age),
                    furnishing: currentFormData.furnishing
                })
            });
            
            const result = await response.json();
            
            if (result.error) {
                alert(`Error: ${result.error}`);
                if (result.error.includes('train')) {
                    if (confirm('Model needs to be trained. Would you like to train it now?')) {
                        await retrainModel();
                        await submitFormData(currentFormData);
                    }
                }
            } else {
                // Show prediction result
                setElementText('predicted-price', formatInr(result.prediction));
                setElementText('development-potential', result.development_potential);
                toggleElementVisibility('prediction-result', true);
                
                // Show result below map
                setElementText('map-price', formatInr(result.prediction));
                setElementText('map-location', currentFormData.location);
                setElementText('map-details', 
                    `${currentFormData.area} sq ft, ${currentFormData.bhk} BHK, ${currentFormData.furnishing}`);
                toggleElementVisibility('map-result', true);
                
                // Update map and amenities
                updateMapAndAmenities(currentFormData.location, result.prediction);
                
                // Load property images
                loadPropertyImages();
                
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

// Update map and amenities
function updateMapAndAmenities(location, price) {
    // Clear existing markers
    clearMapMarkers();
    
    // Get city coordinates
    const coords = cityCoordinates[location] || [20.5937, 78.9629];
    
    // Create a custom house icon
    const houseIcon = L.icon({
        iconUrl: 'https://cdn-icons-png.flaticon.com/512/25/25613.png',
        iconSize: [35, 35],
        iconAnchor: [17, 35],
        popupAnchor: [0, -35]
    });
    
    // Add property marker
    const propertyMarker = L.marker(coords, {icon: houseIcon})
        .addTo(map)
        .bindPopup(`
            <div style="text-align: center; min-width: 200px;">
                <h3 style="margin: 5px 0; color: #2c3e50;">${location}</h3>
                <p style="margin: 5px 0; font-weight: bold; color: #27ae60; font-size: 16px;">${formatInr(price)}</p>
                <p style="margin: 5px 0; color: #7f8c8d;">${currentFormData.area} sq ft, ${currentFormData.bhk} BHK</p>
                <p style="margin: 5px 0; color: #7f8c8d;">${currentFormData.furnishing}, ${currentFormData.utilities} utilities</p>
            </div>
        `)
        .openPopup();
    
    amenityMarkers.push(propertyMarker);
    
    // Set map view
    map.setView(coords, 12);
    
    // Load amenities for this location
    loadAmenities(location, coords);
    
    // Add amenities to map
    updateAmenitiesOnMap();
}

// Load amenities for location
async function loadAmenities(location, coords) {
    try {
        // Get hospitals from backend
        const hospitalsResponse = await fetch(`http://localhost:5000/hospitals/${location}`);
        const hospitalsData = await hospitalsResponse.json();
        
        // Generate other amenities (temples, police stations, etc.)
        const amenities = generateAmenities(location, coords, hospitalsData.hospitals || []);
        
        // Display amenities list
        displayAmenitiesList(amenities);
        
    } catch (error) {
        console.error('Error loading amenities:', error);
        // Generate sample amenities if API fails
        const amenities = generateAmenities(location, coords, []);
        displayAmenitiesList(amenities);
    }
}

// Generate amenities data
function generateAmenities(location, coords, hospitals) {
    const amenities = [];
    
    // Add hospitals
    hospitals.forEach(hospital => {
        amenities.push({
            type: 'hospital',
            name: hospital.name,
            distance: (Math.random() * 3 + 0.5).toFixed(1) + ' km',
            icon: 'amenity-hospital',
            lat: hospital.lat || coords[0] + (Math.random() - 0.5) * 0.02,
            lng: hospital.lng || coords[1] + (Math.random() - 0.5) * 0.02
        });
    });
    
    // Generate other amenities
    const amenityTypes = [
        { type: 'temple', name: 'Temple', count: 3, icon: 'amenity-temple' },
        { type: 'police', name: 'Police Station', count: 2, icon: 'amenity-police' },
        { type: 'school', name: 'School', count: 4, icon: 'amenity-school' },
        { type: 'mall', name: 'Shopping Mall', count: 2, icon: 'amenity-mall' }
    ];
    
    amenityTypes.forEach(amenityType => {
        for (let i = 1; i <= amenityType.count; i++) {
            amenities.push({
                type: amenityType.type,
                name: `${amenityType.name} ${i} - ${location}`,
                distance: (Math.random() * 3 + 0.5).toFixed(1) + ' km',
                icon: amenityType.icon,
                lat: coords[0] + (Math.random() - 0.5) * 0.03,
                lng: coords[1] + (Math.random() - 0.5) * 0.03
            });
        }
    });
    
    return amenities;
}

// Display amenities list
function displayAmenitiesList(amenities) {
    const container = getElement('amenities-container');
    if (!container) return;
    
    container.innerHTML = '';
    
    // Group amenities by type
    const amenitiesByType = {};
    amenities.forEach(amenity => {
        if (!amenitiesByType[amenity.type]) {
            amenitiesByType[amenity.type] = [];
        }
        amenitiesByType[amenity.type].push(amenity);
    });
    
    // Display amenities grouped by type
    Object.keys(amenitiesByType).forEach(type => {
        const typeHeader = document.createElement('h5');
        typeHeader.textContent = type.charAt(0).toUpperCase() + type.slice(1) + 's';
        typeHeader.style.margin = '10px 0 5px 0';
        typeHeader.style.color = '#2c3e50';
        container.appendChild(typeHeader);
        
        amenitiesByType[type].forEach(amenity => {
            const item = document.createElement('div');
            item.className = 'amenity-item';
            item.innerHTML = `
                <div class="amenity-icon ${amenity.icon}"></div>
                <div style="flex: 1;">
                    <strong>${amenity.name}</strong><br>
                    <small>Distance: ${amenity.distance}</small>
                </div>
            `;
            container.appendChild(item);
        });
    });
}

// Update amenities on map based on checkbox selection
function updateAmenitiesOnMap() {
    // Clear existing amenity markers
    amenityMarkers.forEach(marker => {
        if (marker.amenityType) {
            map.removeLayer(marker);
        }
    });
    
    // Get selected amenity types
    const selectedAmenities = Array.from(document.querySelectorAll('input[name="amenity"]:checked'))
        .map(checkbox => checkbox.value);
    
    // Add selected amenities to map
    selectedAmenities.forEach(amenityType => {
        addSampleAmenities(amenityType);
    });
    
    // Add legend
    addLegend();
}

// Add sample amenities to map
function addSampleAmenities(amenityType) {
    const coords = cityCoordinates[currentLocation] || [20.5937, 78.9629];
    const icons = {
        hospital: { color: '#e74c3c', icon: '🏥', name: 'Hospital' },
        temple: { color: '#f39c12', icon: '🛕', name: 'Temple' },
        police: { color: '#3498db', icon: '🚓', name: 'Police Station' },
        school: { color: '#9b59b6', icon: '🏫', name: 'School' },
        mall: { color: '#1abc9c', icon: '🛍️', name: 'Shopping Mall' }
    };
    
    const icon = icons[amenityType];
    if (!icon) return;
    
    // Add 3-5 sample amenities around the location
    const count = Math.floor(Math.random() * 3) + 2;
    for (let i = 0; i < count; i++) {
        const lat = coords[0] + (Math.random() - 0.5) * 0.03;
        const lng = coords[1] + (Math.random() - 0.5) * 0.03;
        
        const marker = L.marker([lat, lng], {
            icon: L.divIcon({
                html: `<div style="background-color: ${icon.color}; color: white; border-radius: 50%; width: 30px; height: 30px; display: flex; align-items: center; justify-content: center; font-size: 16px; border: 2px solid white; box-shadow: 0 2px 5px rgba(0,0,0,0.2);">${icon.icon}</div>`,
                iconSize: [30, 30],
                className: 'amenity-marker'
            })
        })
        .addTo(map)
        .bindPopup(`<b>${icon.name}</b><br>Near ${currentLocation}<br>Distance: ${(Math.random() * 3 + 0.5).toFixed(1)} km`);
        
        marker.amenityType = amenityType;
        amenityMarkers.push(marker);
    }
}

// Add legend to map
function addLegend() {
    // Remove existing legend
    const existingLegend = document.querySelector('.leaflet-bottom.leaflet-right .legend');
    if (existingLegend) {
        existingLegend.remove();
    }
    
    const legend = L.control({ position: 'bottomright' });
    
    legend.onAdd = function(map) {
        const div = L.DomUtil.create('div', 'legend');
        div.innerHTML = `
            <h4 style="margin: 0 0 10px 0; font-size: 14px;">Amenities Legend</h4>
            <div class="legend-item"><div class="legend-color" style="background-color: #e74c3c"></div> Hospitals</div>
            <div class="legend-item"><div class="legend-color" style="background-color: #f39c12"></div> Temples</div>
            <div class="legend-item"><div class="legend-color" style="background-color: #3498db"></div> Police Stations</div>
            <div class="legend-item"><div class="legend-color" style="background-color: #9b59b6"></div> Schools</div>
            <div class="legend-item"><div class="legend-color" style="background-color: #1abc9c"></div> Shopping Malls</div>
        `;
        return div;
    };
    
    legend.addTo(map);
}

// Clear all map markers
function clearMapMarkers() {
    amenityMarkers.forEach(marker => {
        map.removeLayer(marker);
    });
    amenityMarkers = [];
}

// Load property images
function loadPropertyImages() {
    const container = getElement('property-images');
    const cityName = getElement('city-name');
    
    if (!container || !cityName) return;
    
    cityName.textContent = currentLocation || 'Selected City';
    
    const images = cityImages[currentLocation] || defaultImages;
    
    container.innerHTML = '';
    
    if (!currentLocation) {
        container.innerHTML = '<div class="image-placeholder"><p>Select a location to view property images</p></div>';
        return;
    }
    
    images.forEach(image => {
        const imageDiv = document.createElement('div');
        imageDiv.className = 'property-image';
        imageDiv.innerHTML = `
            <img src="${image.url}" alt="${image.title}" onerror="this.src='https://images.unsplash.com/photo-1567599668306-0f8c1466c73a?w=400'">
            <div class="image-info">
                <h4>${image.title}</h4>
                <p>${currentLocation}</p>
                <small>${currentFormData ? `${currentFormData.bhk} BHK, ${currentFormData.area} sq ft` : 'Property'}</small>
            </div>
        `;
        container.appendChild(imageDiv);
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

// Load charts
async function loadCharts() {
    const location = currentLocation || (getElement('location') ? getElement('location').value : '') || 'Mumbai';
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
        
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        
        const data = await response.json();
        
        if (data.error) {
            console.error('Error loading charts:', data.error);
            setElementText('chart-title', 'Error loading chart data');
            return;
        }
        
        // Update chart title based on type
        const chartTitleMap = {
            'price_trend': `Price Trend for ${location}`,
            'price_comparison': 'Price Comparison by Location',
            'feature_impact': 'Feature Impact on Price',
            'market_analysis': 'Market Analysis',
            'development_potential': 'Development Potential'
        };
        
        setElementText('chart-title', chartTitleMap[chartType] || 'Market Chart');
        
        // Update statistics
        if (data.stats) {
            setElementText('avg-price', formatInr(data.stats.avg_price));
            setElementText('price-change', `${data.stats.price_change > 0 ? '+' : ''}${data.stats.price_change}%`);
            
            const priceChangeElement = getElement('price-change');
            if (priceChangeElement) {
                priceChangeElement.style.color = data.stats.price_change >= 0 ? 'green' : 'red';
            }
            
            setElementText('transactions', data.stats.transactions);
        }
        
        // Render the chart
        renderChart(data, chartType, location);
        
        // Show chart canvas
        if (chartCanvas) {
            chartCanvas.style.display = 'block';
        }
    } catch (error) {
        console.error('Failed to load charts:', error);
        setElementText('chart-title', 'Error loading chart data');
        // Show sample chart data for demo
        showSampleChart(chartType, location);
    }
}

// Render chart based on type
function renderChart(data, chartType, location) {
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
            chartConfig = getPriceTrendConfig(data, location);
            break;
        case 'price_comparison':
            chartConfig = getPriceComparisonConfig(data, location);
            break;
        case 'feature_impact':
            chartConfig = getFeatureImpactConfig(data, location);
            break;
        case 'market_analysis':
            chartConfig = getMarketAnalysisConfig(data, location);
            break;
        case 'development_potential':
            chartConfig = getDevelopmentPotentialConfig(data, location);
            break;
        default:
            chartConfig = getPriceTrendConfig(data, location);
    }
    
    if (chartConfig) {
        priceChart = new Chart(ctx, chartConfig);
    }
}

// Chart configuration for price trend
function getPriceTrendConfig(data, location) {
    const labels = data.labels || generateMonths(6);
    const values = data.values || generateSamplePriceData(location, 6);
    
    return {
        type: 'line',
        data: {
            labels: labels,
            datasets: [{
                label: 'Price Trend (₹)',
                data: values,
                borderColor: 'rgb(75, 192, 192)',
                backgroundColor: 'rgba(75, 192, 192, 0.1)',
                tension: 0.4,
                fill: true,
                pointBackgroundColor: 'rgb(75, 192, 192)',
                pointBorderColor: '#fff',
                pointBorderWidth: 2,
                pointRadius: 4,
                pointHoverRadius: 6
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                title: {
                    display: true,
                    text: `Price Trend for ${location}`,
                    font: {
                        size: 16,
                        weight: 'bold'
                    }
                },
                tooltip: {
                    callbacks: {
                        label: function(context) {
                            return `Price: ${formatInr(context.raw)}`;
                        }
                    }
                },
                legend: {
                    display: true,
                    position: 'top'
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
                                return '₹' + value.toLocaleString();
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
function getPriceComparisonConfig(data, location) {
    const labels = data.labels || ['Mumbai', 'Delhi', 'Bangalore', 'Hyderabad', 'Chennai'];
    const values = data.values || [25000000, 18000000, 15000000, 10000000, 12000000];
    
    return {
        type: 'bar',
        data: {
            labels: labels,
            datasets: [{
                label: 'Average Price (₹)',
                data: values,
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
                borderWidth: 2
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
                        size: 16,
                        weight: 'bold'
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
                    beginAtZero: true,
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
                                return '₹' + value.toLocaleString();
                            }
                        }
                    }
                }
            }
        }
    };
}

// Chart configuration for feature impact
function getFeatureImpactConfig(data, location) {
    const labels = data.labels || ['Area', 'BHK', 'Utilities', 'Age', 'Furnishing'];
    const values = data.values || [85, 78, 65, 45, 55];
    
    return {
        type: 'radar',
        data: {
            labels: labels,
            datasets: [{
                label: 'Feature Impact (%)',
                data: values,
                backgroundColor: 'rgba(255, 99, 132, 0.2)',
                borderColor: 'rgba(255, 99, 132, 1)',
                pointBackgroundColor: 'rgba(255, 99, 132, 1)',
                pointBorderColor: '#fff',
                pointHoverBackgroundColor: '#fff',
                pointHoverBorderColor: 'rgba(255, 99, 132, 1)',
                pointRadius: 4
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
                        size: 16,
                        weight: 'bold'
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
                        },
                        stepSize: 20
                    }
                }
            }
        }
    };
}

// Chart configuration for market analysis
function getMarketAnalysisConfig(data, location) {
    const labels = data.labels || ['Luxury', 'Mid-range', 'Budget', 'New Construction', 'Fixer-upper'];
    const values = data.values || [25, 35, 20, 15, 5];
    
    return {
        type: 'doughnut',
        data: {
            labels: labels,
            datasets: [{
                data: values,
                backgroundColor: [
                    'rgba(255, 99, 132, 0.8)',
                    'rgba(54, 162, 235, 0.8)',
                    'rgba(255, 206, 86, 0.8)',
                    'rgba(75, 192, 192, 0.8)',
                    'rgba(153, 102, 255, 0.8)'
                ],
                borderColor: [
                    'rgba(255, 99, 132, 1)',
                    'rgba(54, 162, 235, 1)',
                    'rgba(255, 206, 86, 1)',
                    'rgba(75, 192, 192, 1)',
                    'rgba(153, 102, 255, 1)'
                ],
                borderWidth: 2,
                hoverOffset: 15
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
                        size: 16,
                        weight: 'bold'
                    }
                },
                tooltip: {
                    callbacks: {
                        label: function(context) {
                            return `${context.label}: ${context.raw}%`;
                        }
                    }
                },
                legend: {
                    position: 'right'
                }
            }
        }
    };
}

// Chart configuration for development potential
function getDevelopmentPotentialConfig(data, location) {
    const labels = data.labels || ['Infrastructure', 'Accessibility', 'Land Availability', 'Market Demand', 'Regulatory Support'];
    const values = data.values || [85, 78, 65, 72, 60];
    
    return {
        type: 'bar',
        data: {
            labels: labels,
            datasets: [{
                label: 'Development Score (%)',
                data: values,
                backgroundColor: 'rgba(54, 162, 235, 0.7)',
                borderColor: 'rgba(54, 162, 235, 1)',
                borderWidth: 2
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                title: {
                    display: true,
                    text: 'Development Potential Analysis',
                    font: {
                        size: 16,
                        weight: 'bold'
                    }
                }
            },
            scales: {
                y: {
                    beginAtZero: true,
                    max: 100,
                    title: {
                        display: true,
                        text: 'Score (%)'
                    },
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

// Helper functions for sample data
function generateMonths(count) {
    const months = [];
    const now = new Date();
    for (let i = count - 1; i >= 0; i--) {
        const date = new Date(now.getFullYear(), now.getMonth() - i, 1);
        months.push(date.toLocaleDateString('en-US', { month: 'short', year: '2-digit' }));
    }
    return months;
}

function generateSamplePriceData(location, count) {
    const basePrices = {
        'Mumbai': 25000000,
        'Delhi': 18000000,
        'Bangalore': 15000000,
        'Hyderabad': 10000000,
        'Chennai': 12000000,
        'Kolkata': 9000000,
        'Pune': 13000000,
        'Ahmedabad': 8000000
    };
    
    const basePrice = basePrices[location] || 10000000;
    const prices = [];
    
    for (let i = 0; i < count; i++) {
        const variation = 1 + (Math.random() - 0.5) * 0.1 * (i / count);
        prices.push(Math.round(basePrice * variation));
    }
    
    return prices;
}

// Show sample chart when API fails
function showSampleChart(chartType, location) {
    const sampleData = {
        labels: generateMonths(6),
        values: generateSamplePriceData(location, 6),
        stats: {
            avg_price: generateSamplePriceData(location, 1)[0],
            price_change: (Math.random() * 15 - 5).toFixed(1),
            transactions: Math.floor(Math.random() * 1000) + 500
        }
    };
    
    renderChart(sampleData, chartType, location);
    
    const chartCanvas = getElement('price-chart');
    if (chartCanvas) {
        chartCanvas.style.display = 'block';
    }
    
    setElementText('chart-title', `Sample ${chartType.replace('_', ' ')} for ${location}`);
}

// Load developers
async function loadDevelopers() {
    const location = currentLocation || (getElement('location') ? getElement('location').value : '') || 'Mumbai';
    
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
        
        if (data.developers && data.developers.length === 0) {
            developersList.innerHTML = '<p>No developers found for this location.</p>';
            return;
        }
        
        const developers = data.developers || [
            {name: 'Sample Developer', phone: 'XXXX-XXXXXX', email: 'contact@developer.com', website: 'https://developer.com'}
        ];
        
        developers.forEach(developer => {
            const card = document.createElement('div');
            card.className = 'developer-card';
            card.innerHTML = `
                <h4>${developer.name}</h4>
                <p>📞 ${developer.phone}</p>
                ${developer.email ? `<p>📧 ${developer.email}</p>` : ''}
                ${developer.website ? `<p>🌐 <a href="${developer.website}" target="_blank">${developer.website}</a></p>` : ''}
                <p style="color: #666; font-size: 14px; margin-top: 10px;">Specializes in ${location} properties</p>
            `;
            developersList.appendChild(card);
        });
    } catch (error) {
        console.error('Failed to load developers:', error);
        // Show sample developers
        const developersList = getElement('developers-list');
        if (developersList) {
            developersList.innerHTML = `
                <div class="developer-card">
                    <h4>Sample Developer</h4>
                    <p>📞 XXXX-XXXXXX</p>
                    <p>📧 contact@developer.com</p>
                    <p>🌐 <a href="#" target="_blank">https://developer.com</a></p>
                    <p style="color: #666; font-size: 14px; margin-top: 10px;">Specializes in ${location} properties</p>
                </div>
            `;
        }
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
            const priceInr = usdToInr(result.prediction);
            setElementText('predicted-price', formatInr(priceInr));
            toggleElementVisibility('prediction-result', true);
        }
    } catch (error) {
        alert('Failed to get prediction. Please try again.');
        console.error(error);
    }
}

// Initialize when DOM is loaded
document.addEventListener('DOMContentLoaded', function() {
    // Add Indian cities to the location datalist
    const cityList = getElement('city-list');
    if (cityList) {
        Object.keys(cityCoordinates).forEach(city => {
            const option = document.createElement('option');
            option.value = city;
            cityList.appendChild(option);
        });
    }
    
    // Add legend on initial load
    addLegend();
    
    // Load charts if charts tab is active
    const chartsTab = getElement('charts-tab');
    if (chartsTab && chartsTab.classList.contains('active')) {
        loadCharts();
    }
    
    // Load property images tab by default if location is selected
    const propertyTab = getElement('property-tab');
    if (propertyTab && propertyTab.classList.contains('active')) {
        loadPropertyImages();
    }
});