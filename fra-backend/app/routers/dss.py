"""
Decision Support System router for scheme recommendations
"""

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List, Dict, Any
import logging
import json

from app.database import get_db
from app.models.fra_claim import FRAClaim
from app.models.village import Village
from app.models.asset import Asset
from app.models.scheme import Scheme
from app.services.dss_service import DSSService

logger = logging.getLogger(__name__)
router = APIRouter()

# Pydantic models
from pydantic import BaseModel

class DSSRecommendationRequest(BaseModel):
    claim_id: Optional[str] = None
    village_id: Optional[int] = None
    holder_name: Optional[str] = None

class DSSRecommendationResponse(BaseModel):
    claim_id: str
    holder_name: str
    village_name: str
    recommendation: str
    confidence: float
    eligible_schemes: List[Dict[str, Any]]
    reasons: List[str]
    risk_factors: List[str]

@router.post("/recommend", response_model=DSSRecommendationResponse)
async def get_dss_recommendation(
    request: DSSRecommendationRequest,
    db: Session = Depends(get_db)
):
    """Get DSS recommendation for FRA claim or village"""
    try:
        # Find the claim or village
        claim = None
        village = None
        
        if request.claim_id:
            claim = db.query(FRAClaim).filter(FRAClaim.claim_id == request.claim_id).first()
            if not claim:
                raise HTTPException(
                    status_code=status.HTTP_404_NOT_FOUND,
                    detail=f"Claim with ID {request.claim_id} not found"
                )
            village = claim.village
        
        elif request.village_id:
            village = db.query(Village).filter(Village.id == request.village_id).first()
            if not village:
                raise HTTPException(
                    status_code=status.HTTP_404_NOT_FOUND,
                    detail=f"Village with ID {request.village_id} not found"
                )
        
        elif request.holder_name:
            claim = db.query(FRAClaim).filter(FRAClaim.holder_name.ilike(f"%{request.holder_name}%")).first()
            if claim:
                village = claim.village
        
        if not village:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Could not identify village or claim for recommendation"
            )
        
        # Initialize DSS service
        dss_service = DSSService()
        
        # Get village assets for analysis
        assets = db.query(Asset).filter(Asset.village_id == village.id).all()
        
        # Get all available schemes
        schemes = db.query(Scheme).filter(Scheme.is_active == True).all()
        
        # Run DSS analysis
        logger.info(f"Running DSS analysis for village {village.name}")
        
        analysis_result = await dss_service.analyze_eligibility(
            village=village,
            claim=claim,
            assets=assets,
            available_schemes=schemes
        )
        
        # Format response
        holder_name = claim.holder_name if claim else "Village Community"
        claim_id = claim.claim_id if claim else f"VILLAGE-{village.id}"
        
        return DSSRecommendationResponse(
            claim_id=claim_id,
            holder_name=holder_name,
            village_name=village.name,
            recommendation=analysis_result["recommendation"],
            confidence=analysis_result["confidence"],
            eligible_schemes=analysis_result["eligible_schemes"],
            reasons=analysis_result["reasons"],
            risk_factors=analysis_result["risk_factors"]
        )
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"DSS recommendation error: {e}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to generate DSS recommendation"
        )

@router.get("/schemes")
async def get_available_schemes(
    category: str = None,
    db: Session = Depends(get_db)
):
    """Get available Central Sector Schemes"""
    try:
        query = db.query(Scheme).filter(Scheme.is_active == True)
        
        if category:
            query = query.filter(Scheme.category.ilike(f"%{category}%"))
        
        schemes = query.all()
        
        return {
            "schemes": [scheme.to_dict() for scheme in schemes],
            "total": len(schemes)
        }
        
    except Exception as e:
        logger.error(f"Get schemes error: {e}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to retrieve schemes"
        )

@router.get("/schemes/{scheme_id}")
async def get_scheme_details(
    scheme_id: int,
    db: Session = Depends(get_db)
):
    """Get detailed information about a specific scheme"""
    try:
        scheme = db.query(Scheme).filter(Scheme.id == scheme_id).first()
        
        if not scheme:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Scheme with ID {scheme_id} not found"
            )
        
        return scheme.to_dict()
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Get scheme details error: {e}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to retrieve scheme details"
        )

@router.get("/analysis/{village_id}")
async def get_village_analysis(
    village_id: int,
    db: Session = Depends(get_db)
):
    """Get comprehensive DSS analysis for a village"""
    try:
        village = db.query(Village).filter(Village.id == village_id).first()
        if not village:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Village with ID {village_id} not found"
            )
        
        # Get village data
        claims = db.query(FRAClaim).filter(FRAClaim.village_id == village_id).all()
        assets = db.query(Asset).filter(Asset.village_id == village_id).all()
        schemes = db.query(Scheme).filter(Scheme.is_active == True).all()
        
        # Initialize DSS service
        dss_service = DSSService()
        
        # Run comprehensive analysis
        analysis = await dss_service.comprehensive_village_analysis(
            village=village,
            claims=claims,
            assets=assets,
            schemes=schemes
        )
        
        return analysis
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Village analysis error: {e}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to analyze village"
        )
