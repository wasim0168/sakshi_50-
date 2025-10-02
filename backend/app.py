from flask import Flask, request, jsonify
from flask_cors import CORS
import pandas as pd
import json
import os
import random
import requests
import time
from datetime import datetime, timedelta
from geopy.geocoders import Nominatim
from modules.data_collection import DataCollector
# from modules.data_preprocessing import DataPreprocessor
# from modules.feature_engineering import FeatureEngineer
# from modules.model_training import ModelTrainer
# from modules.prediction import Predictor
# from modules.visualization import Visualizer

app = Flask(__name__)
CORS(app)

# Load developer contacts
try:
    with open('developer_contacts.json', 'r') as f:
        developer_contacts = json.load(f)
except FileNotFoundError:
    print("developer_contacts.json not found, using empty data")
    developer_contacts = {}

# Load hospital data
try:
    with open('hospital_data.json', 'r') as f:
        hospital_data = json.load(f)
except FileNotFoundError:
    print("hospital_data.json not found, using empty data")
    hospital_data = {}

# Initialize geocoder
geolocator = Nominatim(user_agent="house_price_prediction")

# Initialize modules
data_collector = DataCollector()
# data_preprocessor = DataPreprocessor()
# feature_engineer = FeatureEngineer()
# model_trainer = ModelTrainer()
# predictor = Predictor()
# visualizer = Visualizer()

def geocode_hospitals():
    """Geocode hospital addresses to get coordinates if missing"""
    print("Geocoding hospital addresses...")
    for location, hospitals in hospital_data.items():
        for hospital in hospitals:
            if 'lat' not in hospital or 'lng' not in hospital:
                try:
                    # Geocode the address
                    full_address = f"{hospital['address']}, {location}"
                    location_data = geolocator.geocode(full_address)
                    
                    if location_data:
                        hospital['lat'] = location_data.latitude
                        hospital['lng'] = location_data.longitude
                        print(f"Geocoded {hospital['name']}: {hospital['lat']}, {hospital['lng']}")
                    else:
                        # Fallback: use approximate coordinates based on location
                        print(f"Could not geocode {hospital['name']}, using fallback coordinates")
                        hospital['lat'] = get_fallback_coordinates(location)[0]
                        hospital['lng'] = get_fallback_coordinates(location)[1]
                    
                    # Add delay to respect rate limits
                    time.sleep(1)
                except Exception as e:
                    print(f"Error geocoding {hospital['name']}: {str(e)}")
                    # Use fallback coordinates
                    hospital['lat'] = get_fallback_coordinates(location)[0]
                    hospital['lng'] = get_fallback_coordinates(location)[1]
    print("Hospital geocoding completed.")

def get_fallback_coordinates(location):
    """Get fallback coordinates based on location name"""
    # Simple fallback coordinates for demo purposes
    coordinates = {
        'Mumbai': (19.0760, 72.8777),
        'Delhi': (28.7041, 77.1025),
        'Bangalore': (12.9716, 77.5946),
        'Hyderabad': (17.3850, 78.4867),
        'Chennai': (13.0827, 80.2707),
        'Kolkata': (22.5726, 88.3639),
        'Pune': (18.5204, 73.8567),
        'Ahmedabad': (23.0225, 72.5714),
        'Downtown': (40.7128, -74.0060),
        'Suburbia': (40.7200, -74.0200),
        'Westside': (40.7050, -74.0300),
        'Eastside': (40.7150, -74.0100),
        'Northside': (40.7250, -74.0150),
        'Southside': (40.7000, -74.0050),
        'Riverside': (40.7100, -74.0250),
        'Hillside': (40.7150, -74.0350),
        'Lakeside': (40.7050, -74.0400)
    }
    return coordinates.get(location, (19.0760, 72.8777))  # Default to Mumbai coordinates

# Geocode hospitals on startup (only if hospital data exists)
if hospital_data:
    try:
        geocode_hospitals()
    except Exception as e:
        print(f"Error during hospital geocoding: {str(e)}")

# Load or train model - Commented out for now to avoid errors
model = None
development_model = None

# Comment out model training temporarily to avoid errors
"""
try:
    if os.path.exists('models/trained_model.pkl'):
        model = model_trainer.load_model('models/trained_model.pkl')
        print("Price prediction model loaded successfully")
    else:
        print("Training new price prediction model...")
        # Load sample data
        data = pd.read_csv('data/sample_data.csv')
        
        # Preprocess data
        data = data_preprocessor.handle_missing_values(data)
        
        # Feature engineering
        X = data.drop('price', axis=1)
        y = data['price']
        
        # Encode categorical variables
        if 'location' in X.columns:
            X = data_preprocessor.encode_categorical(X, ['location'])
        
        # Split data
        X_train, X_test, y_train, y_test = model_trainer.train_test_split(X, y)
        
        # Train model
        model = model_trainer.train_model(X_train, y_train, 'random_forest')
        
        # Save model
        os.makedirs('models', exist_ok=True)
        model_trainer.save_model(model, 'models/trained_model.pkl')
        print("Price prediction model trained and saved successfully")
    
    # Load or train development prediction model
    if os.path.exists('models/development_model.pkl'):
        development_model = model_trainer.load_model('models/development_model.pkl')
        print("Development prediction model loaded successfully")
    else:
        print("Training new development prediction model...")
        # Load development data
        dev_data = pd.read_csv('data/development_data.csv')
        
        # Preprocess development data
        dev_data = data_preprocessor.handle_missing_values(dev_data)
        
        # Feature engineering for development data
        X_dev = dev_data.drop('development_potential', axis=1)
        y_dev = dev_data['development_potential']
        
        # Encode categorical variables
        if 'location' in X_dev.columns:
            X_dev = data_preprocessor.encode_categorical(X_dev, ['location'])
        
        # Split development data
        X_train_dev, X_test_dev, y_train_dev, y_test_dev = model_trainer.train_test_split(X_dev, y_dev)
        
        # Train development model
        development_model = model_trainer.train_model(X_train_dev, y_train_dev, 'random_forest')
        
        # Save development model
        model_trainer.save_model(development_model, 'models/development_model.pkl')
        print("Development prediction model trained and saved successfully")

except Exception as e:
    print(f"Error loading/training model: {str(e)}")
    model = None
    development_model = None
"""
    
@app.route('/')
def home():
    return jsonify({
        "message": "House Price Prediction API", 
        "status": "running",
        "endpoints": {
            "/predict": "POST - Predict house price",
            "/predict-development": "POST - Predict development potential", 
            "/developers/<location>": "GET - Get developers for location",
            "/hospitals/<location>": "GET - Get hospitals for location",
            "/charts/<location>": "GET - Get charts data",
            "/geocode-hospitals": "POST - Geocode hospitals"
        }
    })

@app.route('/predict', methods=['POST'])
def predict_price():
    try:
        # If model is not available, return simulated prediction
        if model is None:
            return simulate_prediction(request.json)
        
        data = request.json
        
        # Convert input data to proper format
        input_data = {
            'location': data.get('location', ''),
            'area': float(data.get('area', 0)),
            'bedrooms': int(data.get('bedrooms', 0)),
            'bathrooms': int(data.get('bathrooms', 0)),
            'age': int(data.get('age', 0))
        }
        
        prediction = predictor.predict(model, input_data)
        
        # Also predict development potential
        dev_prediction = predict_development(input_data)
        
        return jsonify({
            'prediction': prediction,
            'development_potential': dev_prediction,
            'currency': 'INR',
            'model_used': 'trained_model'
        })
    except Exception as e:
        return jsonify({'error': str(e)}), 400

def simulate_prediction(data):
    """Simulate prediction when model is not available"""
    try:
        location = data.get('location', 'Mumbai')
        area = float(data.get('area', 1000))
        bedrooms = int(data.get('bedrooms', 2))
        age = int(data.get('age', 5))
        
        # Simple simulation logic
        base_price_per_sqft = {
            'Mumbai': 15000,
            'Delhi': 12000, 
            'Bangalore': 10000,
            'Hyderabad': 8000,
            'Chennai': 7500,
            'Kolkata': 7000,
            'Pune': 9000,
            'Ahmedabad': 6000
        }
        
        base_price = base_price_per_sqft.get(location, 8000)
        bhk_multiplier = 1 + (bedrooms * 0.1)
        age_discount = max(0.7, 1 - (age * 0.01))  # Max 30% discount for age
        
        predicted_price = area * base_price * bhk_multiplier * age_discount
        
        # Simulate development potential
        dev_potentials = {
            'Mumbai': 'Very High',
            'Delhi': 'High',
            'Bangalore': 'Very High', 
            'Hyderabad': 'High',
            'Chennai': 'Medium',
            'Kolkata': 'Medium',
            'Pune': 'High',
            'Ahmedabad': 'Medium'
        }
        
        dev_potential = dev_potentials.get(location, 'Low')
        
        return jsonify({
            'prediction': round(predicted_price, 2),
            'development_potential': dev_potential,
            'currency': 'INR',
            'model_used': 'simulation',
            'details': {
                'base_price_per_sqft': base_price,
                'bhk_multiplier': bhk_multiplier,
                'age_discount': age_discount
            }
        })
    except Exception as e:
        return jsonify({'error': f'Simulation error: {str(e)}'}), 400

@app.route('/predict-development', methods=['POST'])
def predict_development_route():
    try:
        # If development model is not available, return simulated prediction
        if development_model is None:
            return simulate_development_prediction(request.json)
        
        data = request.json
        
        # Convert input data to proper format
        input_data = {
            'location': data.get('location', ''),
            'area': float(data.get('area', 0)),
            'population_density': float(data.get('population_density', 0)),
            'distance_to_city_center': float(data.get('distance_to_city_center', 0)),
            'existing_infrastructure': int(data.get('existing_infrastructure', 0))
        }
        
        prediction = predict_development(input_data)
        return jsonify({'development_potential': prediction})
    except Exception as e:
        return jsonify({'error': str(e)}), 400

def simulate_development_prediction(data):
    """Simulate development prediction when model is not available"""
    try:
        location = data.get('location', 'Mumbai')
        
        dev_potentials = {
            'Mumbai': 'Very High',
            'Delhi': 'High',
            'Bangalore': 'Very High',
            'Hyderabad': 'High', 
            'Chennai': 'Medium',
            'Kolkata': 'Medium',
            'Pune': 'High',
            'Ahmedabad': 'Medium'
        }
        
        potential = dev_potentials.get(location, 'Low')
        
        return jsonify({
            'development_potential': potential,
            'model_used': 'simulation'
        })
    except Exception as e:
        return jsonify({'error': f'Simulation error: {str(e)}'}), 400

def predict_development(input_data):
    """Predict development potential"""
    if development_model is None:
        return "Model not available"
    
    # Preprocess input for development prediction
    input_df = pd.DataFrame([input_data])
    
    # Encode location if present
    if 'location' in input_df.columns:
        try:
            input_df['location'] = predictor.encoder.transform([input_data['location']])[0]
        except ValueError:
            input_df['location'] = 0
    
    # Ensure columns are in correct order
    expected_columns = ['location', 'area', 'population_density', 'distance_to_city_center', 'existing_infrastructure']
    for col in expected_columns:
        if col not in input_df.columns:
            input_df[col] = 0
    
    input_df = input_df[expected_columns]
    
    # Make prediction
    prediction = development_model.predict(input_df)
    
    # Convert to categorical value
    potential = float(prediction[0])
    if potential > 0.8:
        return "Very High"
    elif potential > 0.6:
        return "High"
    elif potential > 0.4:
        return "Medium"
    elif potential > 0.2:
        return "Low"
    else:
        return "Very Low"

@app.route('/developers/<location>')
def get_developers(location):
    try:
        # Clean location name
        location = location.strip().title()
        developers = developer_contacts.get(location, [])
        
        # If no developers found, return sample data
        if not developers:
            developers = get_sample_developers(location)
            
        return jsonify({
            'developers': developers,
            'location': location,
            'count': len(developers)
        })
    except Exception as e:
        return jsonify({'error': str(e)}), 400

def get_sample_developers(location):
    """Return sample developers data"""
    sample_developers = {
        'Mumbai': [
            {'name': 'Lodha Group', 'contact': '+91-9876543210', 'specialization': 'Luxury Apartments', 'rating': 4.5},
            {'name': 'Rustomjee', 'contact': '+91-9876543211', 'specialization': 'Residential Complexes', 'rating': 4.2}
        ],
        'Delhi': [
            {'name': 'DLF Limited', 'contact': '+91-9876543212', 'specialization': 'Commercial & Residential', 'rating': 4.3}
        ],
        'Bangalore': [
            {'name': 'Prestige Group', 'contact': '+91-9876543213', 'specialization': 'IT Parks & Apartments', 'rating': 4.4}
        ],
        'Hyderabad': [
            {'name': 'Aparna Constructions', 'contact': '+91-9876543214', 'specialization': 'Residential Projects', 'rating': 4.1}
        ],
        'Chennai': [
            {'name': 'Casagrand', 'contact': '+91-9876543215', 'specialization': 'Budget Housing', 'rating': 4.0}
        ]
    }
    
    return sample_developers.get(location, [
        {'name': f'Local Builder - {location}', 'contact': '+91-XXXXXXXXXX', 'specialization': 'Residential Projects', 'rating': 4.0}
    ])

@app.route('/hospitals/<location>')
def get_hospitals(location):
    try:
        # Clean location name
        location = location.strip().title()
        hospitals = hospital_data.get(location, [])
        
        # If no hospitals found for specific location, try to find nearby
        if not hospitals:
            for loc in hospital_data.keys():
                if location.lower() in loc.lower() or loc.lower() in location.lower():
                    hospitals = hospital_data[loc]
                    break
        
        # If still no hospitals, return sample data
        if not hospitals:
            hospitals = get_sample_hospitals(location)
        
        return jsonify({
            'hospitals': hospitals,
            'location': location,
            'count': len(hospitals)
        })
    except Exception as e:
        return jsonify({'error': str(e)}), 400

def get_sample_hospitals(location):
    """Return sample hospitals data with coordinates"""
    sample_hospitals = {
        'Mumbai': [
            {'name': 'Lilavati Hospital', 'address': 'Bandra West', 'type': 'Multi-specialty', 'lat': 19.0522, 'lng': 72.8245},
            {'name': 'Kokilaben Hospital', 'address': 'Andheri West', 'type': 'Multi-specialty', 'lat': 19.1264, 'lng': 72.8279}
        ],
        'Delhi': [
            {'name': 'Apollo Hospital', 'address': 'Sarita Vihar', 'type': 'Multi-specialty', 'lat': 28.5355, 'lng': 77.2630},
            {'name': 'AIIMS Hospital', 'address': 'Ansari Nagar', 'type': 'Government', 'lat': 28.5672, 'lng': 77.2100}
        ],
        'Bangalore': [
            {'name': 'Manipal Hospital', 'address': 'Old Airport Road', 'type': 'Multi-specialty', 'lat': 12.9583, 'lng': 77.6422},
            {'name': 'Fortis Hospital', 'address': 'Bannerghatta Road', 'type': 'Multi-specialty', 'lat': 12.8939, 'lng': 77.5978}
        ]
    }
    
    # Default sample hospitals with coordinates based on city
    city_coordinates = {
        'Mumbai': (19.0760, 72.8777),
        'Delhi': (28.7041, 77.1025),
        'Bangalore': (12.9716, 77.5946),
        'Hyderabad': (17.3850, 78.4867),
        'Chennai': (13.0827, 80.2707),
        'Kolkata': (22.5726, 88.3639),
        'Pune': (18.5204, 73.8567),
        'Ahmedabad': (23.0225, 72.5714)
    }
    
    base_lat, base_lng = city_coordinates.get(location, (19.0760, 72.8777))
    
    return [
        {
            'name': f'City Hospital - {location}',
            'address': 'Main Road',
            'type': 'Multi-specialty', 
            'lat': base_lat + random.uniform(-0.01, 0.01),
            'lng': base_lng + random.uniform(-0.01, 0.01)
        },
        {
            'name': f'General Hospital - {location}',
            'address': 'Central Area',
            'type': 'Government',
            'lat': base_lat + random.uniform(-0.01, 0.01),
            'lng': base_lng + random.uniform(-0.01, 0.01)
        }
    ]

@app.route('/geocode-hospitals', methods=['POST'])
def geocode_hospitals_endpoint():
    """Endpoint to manually trigger hospital geocoding"""
    try:
        if not hospital_data:
            return jsonify({'error': 'No hospital data available to geocode'}), 400
            
        geocode_hospitals()
        return jsonify({'message': 'Hospital geocoding completed successfully'})
    except Exception as e:
        return jsonify({'error': str(e)}), 400

@app.route('/visualization')
def get_visualization():
    try:
        # For now, return sample visualization data
        # In actual implementation, this would use the visualizer module
        sample_viz_data = {
            'price_distribution': [25, 40, 20, 10, 5],
            'location_analysis': [30, 25, 20, 15, 10],
            'trend_data': [100, 120, 110, 130, 140, 150]
        }
        return jsonify(sample_viz_data)
    except Exception as e:
        return jsonify({'error': str(e)}), 400

@app.route('/charts/<location>')
def get_charts(location):
    try:
        chart_type = request.args.get('chart_type', 'price_trend')
        time_range = int(request.args.get('time_range', 6))
        
        # Generate chart data based on type
        if chart_type == 'price_trend':
            chart_data = generate_price_trend_data(location, time_range)
        elif chart_type == 'price_comparison':
            chart_data = generate_price_comparison_data(location)
        elif chart_type == 'feature_impact':
            chart_data = generate_feature_impact_data(location)
        elif chart_type == 'market_analysis':
            chart_data = generate_market_analysis_data(location)
        elif chart_type == 'development_potential':
            chart_data = generate_development_potential_data(location)
        else:
            return jsonify({'error': 'Invalid chart type'}), 400
        
        # Add statistics
        chart_data['stats'] = {
            'avg_price': generate_avg_price(location),
            'price_change': random.randint(-5, 10),
            'transactions': random.randint(50, 200),
            'hospitals_nearby': len(hospital_data.get(location, [])) or random.randint(3, 8)
        }
        
        return jsonify(chart_data)
    except Exception as e:
        return jsonify({'error': str(e)}), 400

def generate_avg_price(location):
    """Generate average price based on location"""
    base_prices = {
        'Mumbai': 15000000,
        'Delhi': 12000000,
        'Bangalore': 10000000,
        'Hyderabad': 8000000,
        'Chennai': 7500000,
        'Kolkata': 7000000,
        'Pune': 9000000,
        'Ahmedabad': 6000000
    }
    return base_prices.get(location, 8000000)

def generate_price_trend_data(location, months):
    """Generate price trend data for the chart"""
    # Generate dates for the time range
    end_date = datetime.now()
    start_date = end_date - timedelta(days=30*months)
    
    dates = [start_date + timedelta(days=i*30/4) for i in range(months*4)]
    dates = [d.strftime('%Y-%m') for d in dates]
    
    # Generate simulated price data based on location
    base_price = generate_avg_price(location)
    prices = [base_price * (1 + random.uniform(-0.1, 0.2) * (i/len(dates))) for i in range(len(dates))]
    
    return {
        'labels': dates,
        'values': [int(price) for price in prices]
    }

def generate_price_comparison_data(location):
    """Generate price comparison data by location"""
    cities = ['Mumbai', 'Delhi', 'Bangalore', 'Hyderabad', 'Chennai', 'Pune']
    prices = [generate_avg_price(city) for city in cities]
    
    return {
        'labels': cities,
        'values': prices
    }

def generate_feature_impact_data(location):
    """Generate feature impact data"""
    features = ['Area', 'BHK', 'Location', 'Age', 'Amenities']
    impact = [random.randint(60, 95) for _ in range(len(features))]
    
    return {
        'labels': features,
        'values': impact
    }

def generate_market_analysis_data(location):
    """Generate market analysis data"""
    segments = ['Luxury', 'Mid-range', 'Budget', 'New Construction', 'Fixer-upper']
    distribution = [random.randint(10, 40) for _ in range(len(segments))]
    total = sum(distribution)
    distribution = [int((d/total) * 100) for d in distribution]
    
    return {
        'labels': segments,
        'values': distribution
    }

def generate_development_potential_data(location):
    """Generate development potential data"""
    metrics = ['Infrastructure', 'Accessibility', 'Land Availability', 'Market Demand', 'Regulatory Support']
    scores = [random.randint(60, 95) for _ in range(len(metrics))]
    
    return {
        'labels': metrics,
        'values': scores
    }

@app.route('/retrain', methods=['POST'])
def retrain_model():
    try:
        # For now, just return success message since models are commented out
        return jsonify({
            'message': 'Model retraining endpoint - models currently in simulation mode',
            'status': 'success'
        })
        
        # The actual retraining code would go here when models are enabled
        # global model, development_model
        # ... existing retraining code ...
        
    except Exception as e:
        return jsonify({'error': str(e)}), 400

# Health check endpoint
@app.route('/health')
def health_check():
    return jsonify({
        'status': 'healthy',
        'timestamp': datetime.now().isoformat(),
        'models_loaded': model is not None,
        'development_model_loaded': development_model is not None
    })

if __name__ == '__main__':
    print("Starting House Price Prediction API...")
    print("Available endpoints:")
    print("  GET  / - API information")
    print("  POST /predict - Predict house price") 
    print("  POST /predict-development - Predict development potential")
    print("  GET  /developers/<location> - Get developers for location")
    print("  GET  /hospitals/<location> - Get hospitals for location")
    print("  GET  /charts/<location> - Get charts data")
    print("  GET  /health - Health check")
    
    app.run(debug=True, host='0.0.0.0', port=5000)