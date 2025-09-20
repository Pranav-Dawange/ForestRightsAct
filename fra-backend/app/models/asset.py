"""
Asset model for satellite imagery analysis results
"""

from sqlalchemy import Column, Integer, String, Text, DateTime, Float, ForeignKey, Enum
from sqlalchemy.orm import relationship
from geoalchemy2 import Geometry
from datetime import datetime
import enum

from app.database import Base

class AssetType(str, enum.Enum):
    AGRICULTURAL = "agricultural"
    FOREST = "forest"
    WATER_BODY = "water_body"
    HOMESTEAD = "homestead"
    BARREN = "barren"
    GRASSLAND = "grassland"

class Asset(Base):
    __tablename__ = "assets"
    
    id = Column(Integer, primary_key=True, index=True)
    village_id = Column(Integer, ForeignKey("villages.id"), nullable=False)
    
    # Asset classification
    asset_type = Column(Enum(AssetType), nullable=False)
    confidence = Column(Float, default=0.0)  # AI model confidence 0-1
    
    # Geometry
    geom = Column(Geometry('POLYGON', srid=4326), nullable=False)
    area_hectares = Column(Float, default=0.0)
    
    # Satellite imagery metadata
    satellite_source = Column(String(100), nullable=True)  # e.g., "Landsat-8", "Sentinel-2"
    image_date = Column(DateTime, nullable=True)
    cloud_cover = Column(Float, default=0.0)
    
    # AI model information
    model_version = Column(String(50), nullable=True)
    processing_date = Column(DateTime, default=datetime.utcnow)
    
    # Additional properties
    properties = Column(Text, nullable=True)  # JSON string for additional metadata
    
    # Metadata
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    # Relationships
    village = relationship("Village", back_populates="assets")
    
    def __repr__(self):
        return f"<Asset(id={self.id}, type='{self.asset_type}', village_id={self.village_id}, confidence={self.confidence})>"
    
    def to_geojson(self):
        """Convert asset to GeoJSON format"""
        return {
            "type": "Feature",
            "properties": {
                "id": self.id,
                "assetType": self.asset_type.value,
                "confidence": self.confidence,
                "areaHectares": self.area_hectares,
                "satelliteSource": self.satellite_source,
                "imageDate": self.image_date.isoformat() if self.image_date else None,
                "cloudCover": self.cloud_cover,
                "modelVersion": self.model_version,
                "villageId": self.village_id
            },
            "geometry": {
                "type": "Polygon",
                "coordinates": [[[75.6, 21.8], [75.7, 21.8], [75.7, 21.9], [75.6, 21.9], [75.6, 21.8]]]  # Default polygon
            } if not self.geom else None
        }
