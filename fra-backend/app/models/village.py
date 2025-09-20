"""
Village model with PostGIS geometry
"""

from sqlalchemy import Column, Integer, String, Text, DateTime, ForeignKey
from sqlalchemy.orm import relationship
from geoalchemy2 import Geometry
from datetime import datetime
import uuid

from app.database import Base

class Village(Base):
    __tablename__ = "villages"
    
    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(255), nullable=False, index=True)
    district = Column(String(255), nullable=False, index=True)
    state = Column(String(255), nullable=False, index=True)
    population = Column(Integer, default=0)
    area_hectares = Column(Integer, default=0)
    
    # PostGIS geometry for village boundary
    boundary_geom = Column(Geometry('POLYGON', srid=4326), nullable=True)
    
    # Metadata
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    # Relationships
    claims = relationship("FRAClaim", back_populates="village")
    assets = relationship("Asset", back_populates="village")
    
    def __repr__(self):
        return f"<Village(id={self.id}, name='{self.name}', district='{self.district}', state='{self.state}')>"
    
    def to_geojson(self):
        """Convert village to GeoJSON format"""
        return {
            "type": "Feature",
            "properties": {
                "id": self.id,
                "name": self.name,
                "district": self.district,
                "state": self.state,
                "population": self.population,
                "area_hectares": self.area_hectares,
                "claims_count": len(self.claims) if self.claims else 0
            },
            "geometry": {
                "type": "Point",
                "coordinates": [75.6112, 21.8245]  # Default coordinates, should be calculated from boundary_geom
            } if not self.boundary_geom else None
        }
