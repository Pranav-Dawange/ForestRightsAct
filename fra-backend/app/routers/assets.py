"""
Asset mapping router for satellite imagery analysis
"""

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session
from typing import List, Optional
import logging
from datetime import datetime

from app.database import get_db
from app.models.asset import Asset, AssetType
from app.models.village import Village
from app.services.satellite_ai_service import SatelliteAIService

logger = logging.getLogger(__name__)
router = APIRouter()

# Pydantic models
from pydantic import BaseModel

class AssetMappingRequest(BaseModel):
    village_id: int
    satellite_source: Optional[str] = "Landsat-8"
    model_version: Optional[str] = "v1.0"

class AssetMappingResponse(BaseModel):
    village_id: int
    assets_created: int
    processing_time: float
    status: str
    assets: List[dict]

@router.post("/run", response_model=AssetMappingResponse)
async def run_asset_mapping(
    village_id: int = Query(..., description="Village ID to process"),
    satellite_source: str = Query("Landsat-8", description="Satellite data source"),
    model_version: str = Query("v1.0", description="AI model version"),
    db: Session = Depends(get_db)
):
    """Run satellite imagery analysis for a village"""
    try:
        # Check if village exists
        village = db.query(Village).filter(Village.id == village_id).first()
        if not village:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Village with ID {village_id} not found"
            )
        
        # Initialize satellite AI service
        ai_service = SatelliteAIService()
        
        # Run asset mapping
        logger.info(f"Starting asset mapping for village {village_id}")
        start_time = datetime.now()
        
        result = await ai_service.process_village(
            village_id=village_id,
            village_name=village.name,
            satellite_source=satellite_source,
            model_version=model_version
        )
        
        processing_time = (datetime.now() - start_time).total_seconds()
        
        if not result["success"]:
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail=f"Asset mapping failed: {result['error']}"
            )
        
        # Save assets to database
        assets_created = 0
        saved_assets = []
        
        for asset_data in result["assets"]:
            asset = Asset(
                village_id=village_id,
                asset_type=AssetType(asset_data["type"]),
                confidence=asset_data["confidence"],
                area_hectares=asset_data["area_hectares"],
                satellite_source=satellite_source,
                model_version=model_version,
                properties=str(asset_data.get("properties", {}))
            )
            
            db.add(asset)
            saved_assets.append(asset)
            assets_created += 1
        
        db.commit()
        
        # Refresh assets to get IDs
        for asset in saved_assets:
            db.refresh(asset)
        
        logger.info(f"Asset mapping completed for village {village_id}: {assets_created} assets created")
        
        return AssetMappingResponse(
            village_id=village_id,
            assets_created=assets_created,
            processing_time=processing_time,
            status="completed",
            assets=[asset.to_geojson() for asset in saved_assets]
        )
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Asset mapping error: {e}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to process asset mapping"
        )

@router.get("/village/{village_id}")
async def get_village_assets(
    village_id: int,
    asset_type: Optional[str] = None,
    db: Session = Depends(get_db)
):
    """Get assets for a specific village"""
    try:
        query = db.query(Asset).filter(Asset.village_id == village_id)
        
        if asset_type:
            query = query.filter(Asset.asset_type == asset_type)
        
        assets = query.all()
        
        return {
            "village_id": village_id,
            "assets": [asset.to_geojson() for asset in assets],
            "total": len(assets)
        }
        
    except Exception as e:
        logger.error(f"Get village assets error: {e}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to retrieve village assets"
        )

@router.get("/types")
async def get_asset_types():
    """Get available asset types"""
    return {
        "asset_types": [
            {"value": asset_type.value, "label": asset_type.value.replace("_", " ").title()}
            for asset_type in AssetType
        ]
    }

@router.get("/statistics")
async def get_asset_statistics(
    village_id: Optional[int] = None,
    db: Session = Depends(get_db)
):
    """Get asset mapping statistics"""
    try:
        query = db.query(Asset)
        
        if village_id:
            query = query.filter(Asset.village_id == village_id)
        
        assets = query.all()
        
        # Calculate statistics
        stats = {}
        for asset_type in AssetType:
            type_assets = [a for a in assets if a.asset_type == asset_type]
            stats[asset_type.value] = {
                "count": len(type_assets),
                "total_area": sum(a.area_hectares for a in type_assets),
                "avg_confidence": sum(a.confidence for a in type_assets) / len(type_assets) if type_assets else 0
            }
        
        return {
            "statistics": stats,
            "total_assets": len(assets),
            "total_area": sum(a.area_hectares for a in assets)
        }
        
    except Exception as e:
        logger.error(f"Get asset statistics error: {e}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to retrieve asset statistics"
        )
