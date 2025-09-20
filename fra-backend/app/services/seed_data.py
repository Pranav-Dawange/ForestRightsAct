"""
Seed data service for populating database with sample data
"""

import logging
from sqlalchemy.orm import Session
from datetime import datetime
import random

from app.models.village import Village
from app.models.fra_claim import FRAClaim, ClaimStatus, ClaimType
from app.models.asset import Asset, AssetType
from app.models.scheme import Scheme
from app.models.user import User, UserRole
from app.utils.auth import get_password_hash

logger = logging.getLogger(__name__)

def seed_database(db: Session):
    """Seed database with sample data"""
    try:
        logger.info("Starting database seeding...")
        
        # Check if data already exists
        if db.query(Village).count() > 0:
            logger.info("Database already seeded, skipping...")
            return
        
        # Seed villages
        villages = seed_villages(db)
        
        # Seed FRA claims
        seed_fra_claims(db, villages)
        
        # Seed assets
        seed_assets(db, villages)
        
        # Seed schemes
        seed_schemes(db)
        
        # Seed users
        seed_users(db)
        
        db.commit()
        logger.info("Database seeding completed successfully")
        
    except Exception as e:
        logger.error(f"Database seeding error: {e}")
        db.rollback()
        raise

def seed_villages(db: Session) -> list:
    """Seed villages with sample data"""
    villages_data = [
        {
            "name": "Khargone",
            "district": "Khargone",
            "state": "Madhya Pradesh",
            "population": 15000,
            "area_hectares": 2500
        },
        {
            "name": "Mandla",
            "district": "Mandla",
            "state": "Madhya Pradesh",
            "population": 12000,
            "area_hectares": 1800
        },
        {
            "name": "Balaghat",
            "district": "Balaghat",
            "state": "Madhya Pradesh",
            "population": 18000,
            "area_hectares": 3200
        },
        {
            "name": "Seoni",
            "district": "Seoni",
            "state": "Madhya Pradesh",
            "population": 14000,
            "area_hectares": 2100
        },
        {
            "name": "Chhindwara",
            "district": "Chhindwara",
            "state": "Madhya Pradesh",
            "population": 16000,
            "area_hectares": 2800
        },
        {
            "name": "Agartala",
            "district": "West Tripura",
            "state": "Tripura",
            "population": 8000,
            "area_hectares": 1200
        },
        {
            "name": "Bhubaneswar",
            "district": "Khordha",
            "state": "Odisha",
            "population": 22000,
            "area_hectares": 3500
        },
        {
            "name": "Hyderabad",
            "district": "Hyderabad",
            "state": "Telangana",
            "population": 25000,
            "area_hectares": 4000
        }
    ]
    
    villages = []
    for village_data in villages_data:
        village = Village(**village_data)
        db.add(village)
        villages.append(village)
    
    db.flush()  # Get IDs
    logger.info(f"Seeded {len(villages)} villages")
    return villages

def seed_fra_claims(db: Session, villages: list):
    """Seed FRA claims with sample data"""
    claims_data = [
        {
            "claim_id": "FRA-20250127-001",
            "holder_name": "Ramesh Kumar",
            "father_name": "Suresh Kumar",
            "address": "Village Khargone, District Khargone, MP",
            "claim_type": ClaimType.IFR,
            "status": ClaimStatus.APPROVED,
            "area_hectares": 2.5,
            "blockchain_verified": True,
            "ocr_processed": True,
            "ocr_confidence": 85
        },
        {
            "claim_id": "FRA-20250127-002",
            "holder_name": "Sunita Devi",
            "father_name": "Ram Prasad",
            "address": "Village Mandla, District Mandla, MP",
            "claim_type": ClaimType.IFR,
            "status": ClaimStatus.PENDING,
            "area_hectares": 1.8,
            "blockchain_verified": False,
            "ocr_processed": True,
            "ocr_confidence": 78
        },
        {
            "claim_id": "FRA-20250127-003",
            "holder_name": "Village Community",
            "claim_type": ClaimType.CFR,
            "status": ClaimStatus.APPROVED,
            "area_hectares": 15.0,
            "blockchain_verified": True,
            "ocr_processed": True,
            "ocr_confidence": 92
        },
        {
            "claim_id": "FRA-20250127-004",
            "holder_name": "Lakshmi Bai",
            "father_name": "Govind Singh",
            "address": "Village Balaghat, District Balaghat, MP",
            "claim_type": ClaimType.IFR,
            "status": ClaimStatus.UNDER_REVIEW,
            "area_hectares": 3.2,
            "blockchain_verified": False,
            "ocr_processed": True,
            "ocr_confidence": 72
        },
        {
            "claim_id": "FRA-20250127-005",
            "holder_name": "Tribal Community",
            "claim_type": ClaimType.CR,
            "status": ClaimStatus.APPROVED,
            "area_hectares": 8.5,
            "blockchain_verified": True,
            "ocr_processed": True,
            "ocr_confidence": 88
        }
    ]
    
    for i, claim_data in enumerate(claims_data):
        claim_data["village_id"] = villages[i % len(villages)].id
        claim = FRAClaim(**claim_data)
        db.add(claim)
    
    logger.info(f"Seeded {len(claims_data)} FRA claims")

def seed_assets(db: Session, villages: list):
    """Seed assets with sample data"""
    asset_types = list(AssetType)
    
    for village in villages:
        # Generate 3-6 assets per village
        num_assets = random.randint(3, 6)
        
        for i in range(num_assets):
            asset_type = random.choice(asset_types)
            confidence = random.uniform(0.6, 0.95)
            
            # Generate area based on asset type
            if asset_type == AssetType.WATER_BODY:
                area = random.uniform(0.5, 5.0)
            elif asset_type == AssetType.HOMESTEAD:
                area = random.uniform(0.1, 0.5)
            elif asset_type == AssetType.AGRICULTURAL:
                area = random.uniform(2.0, 20.0)
            elif asset_type == AssetType.FOREST:
                area = random.uniform(5.0, 50.0)
            else:
                area = random.uniform(1.0, 10.0)
            
            asset = Asset(
                village_id=village.id,
                asset_type=asset_type,
                confidence=confidence,
                area_hectares=round(area, 2),
                satellite_source="Landsat-8",
                model_version="v1.0",
                properties='{"detection_method": "CNN", "resolution": "30m"}'
            )
            db.add(asset)
    
    logger.info(f"Seeded assets for {len(villages)} villages")

def seed_schemes(db: Session):
    """Seed Central Sector Schemes"""
    schemes_data = [
        {
            "name": "PM-KISAN",
            "description": "Pradhan Mantri Kisan Samman Nidhi - Direct income support to farmers",
            "ministry": "Ministry of Agriculture & Farmers Welfare",
            "category": "Agriculture",
            "eligibility_rules": {
                "land_requirement": "Agricultural land ownership",
                "income_limit": "No income limit",
                "exclusions": ["Government employees", "Income tax payers"]
            },
            "benefits": "₹6,000 per year in three equal installments",
            "amount_range": "₹6,000 per year"
        },
        {
            "name": "Jal Jeevan Mission",
            "description": "Providing tap water connection to every rural household",
            "ministry": "Ministry of Jal Shakti",
            "category": "Water",
            "eligibility_rules": {
                "target": "Rural households without tap water",
                "priority": "Water scarce areas"
            },
            "benefits": "Tap water connection and water quality monitoring",
            "amount_range": "₹1,00,000 - ₹5,00,000 per village"
        },
        {
            "name": "MGNREGA",
            "description": "Mahatma Gandhi National Rural Employment Guarantee Act",
            "ministry": "Ministry of Rural Development",
            "category": "Employment",
            "eligibility_rules": {
                "age": "18-65 years",
                "residence": "Rural area",
                "work_guarantee": "100 days per household per year"
            },
            "benefits": "Guaranteed employment and wage payment",
            "amount_range": "₹200-₹300 per day"
        },
        {
            "name": "DAJGUA",
            "description": "Development of Particularly Vulnerable Tribal Groups and Other Traditional Forest Dwellers",
            "ministry": "Ministry of Tribal Affairs",
            "category": "Tribal Development",
            "eligibility_rules": {
                "target": "PVTGs and forest dwellers",
                "focus": "Forest rights holders",
                "priority": "Tribal areas"
            },
            "benefits": "Livelihood support, skill development, infrastructure",
            "amount_range": "₹50,000 - ₹2,00,000 per beneficiary"
        }
    ]
    
    for scheme_data in schemes_data:
        scheme = Scheme(**scheme_data)
        db.add(scheme)
    
    logger.info(f"Seeded {len(schemes_data)} schemes")

def seed_users(db: Session):
    """Seed users with sample data"""
    users_data = [
        {
            "username": "admin",
            "email": "admin@fra-atlas.gov.in",
            "full_name": "System Administrator",
            "hashed_password": get_password_hash("admin123"),
            "role": UserRole.ADMIN,
            "is_active": True
        },
        {
            "username": "officer1",
            "email": "officer1@fra-atlas.gov.in",
            "full_name": "District Officer",
            "hashed_password": get_password_hash("officer123"),
            "role": UserRole.OFFICER,
            "is_active": True
        },
        {
            "username": "viewer1",
            "email": "viewer1@fra-atlas.gov.in",
            "full_name": "Data Viewer",
            "hashed_password": get_password_hash("viewer123"),
            "role": UserRole.VIEWER,
            "is_active": True
        }
    ]
    
    for user_data in users_data:
        user = User(**user_data)
        db.add(user)
    
    logger.info(f"Seeded {len(users_data)} users")
