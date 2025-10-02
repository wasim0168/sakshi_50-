import pandas as pd
import numpy as np
from sklearn.impute import SimpleImputer
from sklearn.preprocessing import StandardScaler, LabelEncoder

class DataPreprocessor:
    def __init__(self):
        self.scaler = StandardScaler()
        self.imputer = SimpleImputer(strategy='mean')
        self.encoder = LabelEncoder()
        self.fitted = False
    
    def handle_missing_values(self, data, strategy='mean'):
        """Handle missing values in the dataset"""
        if strategy == 'mean':
            imputer = SimpleImputer(strategy='mean')
        elif strategy == 'median':
            imputer = SimpleImputer(strategy='median')
        elif strategy == 'mode':
            imputer = SimpleImputer(strategy='most_frequent')
        else:
            imputer = SimpleImputer(strategy='constant', fill_value=0)
        
        numeric_cols = data.select_dtypes(include=[np.number]).columns
        if len(numeric_cols) > 0:
            data[numeric_cols] = imputer.fit_transform(data[numeric_cols])
        return data
    
    def encode_categorical(self, data, columns):
        """Encode categorical variables"""
        for col in columns:
            if col in data.columns:
                data[col] = self.encoder.fit_transform(data[col])
                self.fitted = True
        return data
    
    def scale_features(self, data, columns):
        """Scale numerical features"""
        if len(columns) > 0:
            data[columns] = self.scaler.fit_transform(data[columns])
        return data
    
    def transform_categorical(self, data, columns):
        """Transform categorical variables using fitted encoder"""
        if self.fitted:
            for col in columns:
                if col in data.columns:
                    # Handle unseen labels by defaulting to first category
                    try:
                        data[col] = self.encoder.transform(data[col])
                    except ValueError:
                        data[col] = 0
        return data