import pandas as pd
import requests
from geopy.geocoders import Nominatim

class DataCollector:
    def __init__(self):
        self.geolocator = Nominatim(user_agent="house_price_prediction")
    def collect_from_csv(self, file_path):
        """Collect data from CSV file"""
        return pd.read_csv(file_path)
    
    def collect_from_api(self, api_url):
        """Collect data from API"""
        response = requests.get(api_url)
        if response.status_code == 200:
            return pd.DataFrame(response.json())
        else:
            raise Exception(f"API request failed with status code {response.status_code}")
    
    def get_coordinates(self, address):
        """Get coordinates from address"""
        location = self.geolocator.geocode(address)
        if location:
            return location.latitude, location.longitude
        return None, None