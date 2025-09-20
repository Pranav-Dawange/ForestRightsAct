"""
Central Sector Scheme model for DSS recommendations
"""

from sqlalchemy import Column, Integer, String, Text, DateTime, Boolean, JSON
from datetime import datetime

from app.database import Base

class Scheme(Base):
    __tablename__ = "schemes"
    
    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(255), nullable=False, unique=True)
    description = Column(Text, nullable=True)
    
    # Scheme details
    ministry = Column(String(255), nullable=True)
    category = Column(String(100), nullable=True)  # e.g., "Agriculture", "Water", "Employment"
    
    # Eligibility rules (JSON format for flexible rule definition)
    eligibility_rules = Column(JSON, nullable=True)
    
    # Benefits
    benefits = Column(Text, nullable=True)
    amount_range = Column(String(100), nullable=True)  # e.g., "₹10,000 - ₹50,000"
    
    # Status
    is_active = Column(Boolean, default=True)
    
    # Metadata
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    def __repr__(self):
        return f"<Scheme(id={self.id}, name='{self.name}', ministry='{self.ministry}')>"
    
    def to_dict(self):
        """Convert scheme to dictionary"""
        return {
            "id": self.id,
            "name": self.name,
            "description": self.description,
            "ministry": self.ministry,
            "category": self.category,
            "eligibilityRules": self.eligibility_rules,
            "benefits": self.benefits,
            "amountRange": self.amount_range,
            "isActive": self.is_active
        }
