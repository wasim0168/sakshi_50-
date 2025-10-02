import pandas as pd
import numpy as np
from sklearn.model_selection import train_test_split
from sklearn.ensemble import RandomForestRegressor
from sklearn.linear_model import LinearRegression
from sklearn.metrics import mean_squared_error, r2_score
import joblib

class ModelTrainer:
    def __init__(self):
        self.models = {
            'random_forest': RandomForestRegressor(n_estimators=100, random_state=42),
            'linear_regression': LinearRegression()
        }
    
    def train_test_split(self, X, y, test_size=0.2, random_state=42):
        """Split data into training and testing sets"""
        return train_test_split(X, y, test_size=test_size, random_state=random_state)
    
    def train_model(self, X_train, y_train, model_type='random_forest'):
        """Train the specified model"""
        model = self.models[model_type]
        model.fit(X_train, y_train)
        return model
    
    def save_model(self, model, file_path):
        """Save the trained model to a file"""
        joblib.dump(model, file_path)
    
    def load_model(self, file_path):
        """Load a trained model from a file"""
        return joblib.load(file_path)