"""
FRA Claim model with PostGIS geometry
"""

from sqlalchemy import Column, Integer, String, Text, DateTime, Boolean, ForeignKey, Enum
from sqlalchemy.orm import relationship
from geoalchemy2 import Geometry
from datetime import datetime
import enum

from app.database import Base

class ClaimStatus(str, enum.Enum):
    PENDING = "pending"
    APPROVED = "approved"
    REJECTED = "rejected"
    UNDER_REVIEW = "under_review"

class ClaimType(str, enum.Enum):
    IFR = "ifr"  # Individual Forest Rights
    CR = "cr"    # Community Rights
    CFR = "cfr"  # Community Forest Resource Rights

class FRAClaim(Base):
    __tablename__ = "fra_claims"
    
    id = Column(Integer, primary_key=True, index=True)
    claim_id = Column(String(50), unique=True, nullable=False, index=True)
    
    # Claimant information
    holder_name = Column(String(255), nullable=False)
    father_name = Column(String(255), nullable=True)
    address = Column(Text, nullable=True)
    phone = Column(String(20), nullable=True)
    
    # Claim details
    claim_type = Column(Enum(ClaimType), nullable=False, default=ClaimType.IFR)
    status = Column(Enum(ClaimStatus), nullable=False, default=ClaimStatus.PENDING)
    area_hectares = Column(Integer, default=0)
    
    # Location
    village_id = Column(Integer, ForeignKey("villages.id"), nullable=False)
    coordinates = Column(Geometry('POINT', srid=4326), nullable=True)
    
    # Documents
    document_url = Column(String(500), nullable=True)
    supporting_docs = Column(Text, nullable=True)  # JSON string of document URLs
    
    # Verification
    blockchain_verified = Column(Boolean, default=False)
    verification_date = Column(DateTime, nullable=True)
    verified_by = Column(String(255), nullable=True)
    
    # AI Processing
    ocr_processed = Column(Boolean, default=False)
    ocr_confidence = Column(Integer, default=0)  # 0-100
    ner_extracted = Column(Text, nullable=True)  # JSON string of extracted entities
    
    # Metadata
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    # Relationships
    village = relationship("Village", back_populates="claims")
    
    def __repr__(self):
        return f"<FRAClaim(id={self.id}, claim_id='{self.claim_id}', holder='{self.holder_name}', status='{self.status}')>"
    
    def to_geojson(self):
        """Convert claim to GeoJSON format"""
        return {
            "type": "Feature",
            "properties": {
                "id": self.claim_id,
                "claimantName": self.holder_name,
                "village": self.village.name if self.village else "Unknown",
                "status": self.status.value,
                "claimType": self.claim_type.value,
                "areaHectares": self.area_hectares,
                "blockchainVerified": self.blockchain_verified,
                "documentUrl": self.document_url,
                "createdAt": self.created_at.isoformat() if self.created_at else None
            },
            "geometry": {
                "type": "Point",
                "coordinates": [75.6212, 21.8345]  # Default coordinates, should be from coordinates field
            } if not self.coordinates else None
        }
