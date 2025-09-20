"""
GIS router for map layers and spatial data
"""

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session
from typing import List, Optional
import logging
import json

from app.database import get_db
from app.models.village import Village
from app.models.fra_claim import FRAClaim
from app.models.asset import Asset
from app.services.geoserver_service import GeoServerService

logger = logging.getLogger(__name__)
router = APIRouter()

@router.get("/layers")
async def get_available_layers(
    state: Optional[str] = Query(None, description="Filter by state"),
    district: Optional[str] = Query(None, description="Filter by district"),
    village: Optional[str] = Query(None, description="Filter by village"),
    db: Session = Depends(get_db)
):
    """Get available map layers from PostGIS/GeoServer"""
    try:
        # Build query for villages
        village_query = db.query(Village)
        
        if state:
            village_query = village_query.filter(Village.state.ilike(f"%{state}%"))
        if district:
            village_query = village_query.filter(Village.district.ilike(f"%{district}%"))
        if village:
            village_query = village_query.filter(Village.name.ilike(f"%{village}%"))
        
        villages = village_query.all()
        
        # Build query for claims
        claims_query = db.query(FRAClaim)
        if villages:
            village_ids = [v.id for v in villages]
            claims_query = claims_query.filter(FRAClaim.village_id.in_(village_ids))
        
        claims = claims_query.all()
        
        # Build query for assets
        assets_query = db.query(Asset)
        if villages:
            village_ids = [v.id for v in villages]
            assets_query = assets_query.filter(Asset.village_id.in_(village_ids))
        
        assets = assets_query.all()
        
        # Convert to GeoJSON
        villages_geojson = {
            "type": "FeatureCollection",
            "features": [v.to_geojson() for v in villages]
        }
        
        claims_geojson = {
            "type": "FeatureCollection",
            "features": [c.to_geojson() for c in claims]
        }
        
        assets_geojson = {
            "type": "FeatureCollection",
            "features": [a.to_geojson() for a in assets]
        }
        
        return {
            "layers": {
                "villages": villages_geojson,
                "claims": claims_geojson,
                "assets": assets_geojson
            },
            "metadata": {
                "villages_count": len(villages),
                "claims_count": len(claims),
                "assets_count": len(assets),
                "filters": {
                    "state": state,
                    "district": district,
                    "village": village
                }
            }
        }
        
    except Exception as e:
        logger.error(f"Get layers error: {e}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to retrieve map layers"
        )

@router.get("/villages")
async def get_villages(
    state: Optional[str] = Query(None, description="Filter by state"),
    district: Optional[str] = Query(None, description="Filter by district"),
    village: Optional[str] = Query(None, description="Filter by village"),
    limit: int = Query(100, description="Maximum number of villages to return"),
    offset: int = Query(0, description="Number of villages to skip"),
    db: Session = Depends(get_db)
):
    """Get villages as GeoJSON"""
    try:
        query = db.query(Village)
        
        if state:
            query = query.filter(Village.state.ilike(f"%{state}%"))
        if district:
            query = query.filter(Village.district.ilike(f"%{district}%"))
        if village:
            query = query.filter(Village.name.ilike(f"%{village}%"))
        
        villages = query.offset(offset).limit(limit).all()
        
        return {
            "type": "FeatureCollection",
            "features": [v.to_geojson() for v in villages]
        }
        
    except Exception as e:
        logger.error(f"Get villages error: {e}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to retrieve villages"
        )

@router.get("/claims")
async def get_claims(
    state: Optional[str] = Query(None, description="Filter by state"),
    district: Optional[str] = Query(None, description="Filter by district"),
    village: Optional[str] = Query(None, description="Filter by village"),
    status: Optional[str] = Query(None, description="Filter by claim status"),
    limit: int = Query(100, description="Maximum number of claims to return"),
    offset: int = Query(0, description="Number of claims to skip"),
    db: Session = Depends(get_db)
):
    """Get FRA claims as GeoJSON"""
    try:
        # First filter villages if location filters are provided
        village_ids = None
        if state or district or village:
            village_query = db.query(Village)
            if state:
                village_query = village_query.filter(Village.state.ilike(f"%{state}%"))
            if district:
                village_query = village_query.filter(Village.district.ilike(f"%{district}%"))
            if village:
                village_query = village_query.filter(Village.name.ilike(f"%{village}%"))
            
            villages = village_query.all()
            village_ids = [v.id for v in villages]
        
        # Query claims
        query = db.query(FRAClaim)
        if village_ids:
            query = query.filter(FRAClaim.village_id.in_(village_ids))
        if status:
            query = query.filter(FRAClaim.status == status)
        
        claims = query.offset(offset).limit(limit).all()
        
        return {
            "type": "FeatureCollection",
            "features": [c.to_geojson() for c in claims]
        }
        
    except Exception as e:
        logger.error(f"Get claims error: {e}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to retrieve claims"
        )

@router.get("/water")
async def get_water_assets(
    state: Optional[str] = Query(None, description="Filter by state"),
    district: Optional[str] = Query(None, description="Filter by district"),
    village: Optional[str] = Query(None, description="Filter by village"),
    db: Session = Depends(get_db)
):
    """Get water body assets as GeoJSON"""
    try:
        # Filter villages if location filters are provided
        village_ids = None
        if state or district or village:
            village_query = db.query(Village)
            if state:
                village_query = village_query.filter(Village.state.ilike(f"%{state}%"))
            if district:
                village_query = village_query.filter(Village.district.ilike(f"%{district}%"))
            if village:
                village_query = village_query.filter(Village.name.ilike(f"%{village}%"))
            
            villages = village_query.all()
            village_ids = [v.id for v in villages]
        
        # Query water assets
        query = db.query(Asset).filter(Asset.asset_type == "water_body")
        if village_ids:
            query = query.filter(Asset.village_id.in_(village_ids))
        
        assets = query.all()
        
        return {
            "type": "FeatureCollection",
            "features": [a.to_geojson() for a in assets]
        }
        
    except Exception as e:
        logger.error(f"Get water assets error: {e}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to retrieve water assets"
        )

@router.get("/forest")
async def get_forest_assets(
    state: Optional[str] = Query(None, description="Filter by state"),
    district: Optional[str] = Query(None, description="Filter by district"),
    village: Optional[str] = Query(None, description="Filter by village"),
    db: Session = Depends(get_db)
):
    """Get forest assets as GeoJSON"""
    try:
        # Filter villages if location filters are provided
        village_ids = None
        if state or district or village:
            village_query = db.query(Village)
            if state:
                village_query = village_query.filter(Village.state.ilike(f"%{state}%"))
            if district:
                village_query = village_query.filter(Village.district.ilike(f"%{district}%"))
            if village:
                village_query = village_query.filter(Village.name.ilike(f"%{village}%"))
            
            villages = village_query.all()
            village_ids = [v.id for v in villages]
        
        # Query forest assets
        query = db.query(Asset).filter(Asset.asset_type == "forest")
        if village_ids:
            query = query.filter(Asset.village_id.in_(village_ids))
        
        assets = query.all()
        
        return {
            "type": "FeatureCollection",
            "features": [a.to_geojson() for a in assets]
        }
        
    except Exception as e:
        logger.error(f"Get forest assets error: {e}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to retrieve forest assets"
        )

@router.get("/landuse")
async def get_landuse_assets(
    state: Optional[str] = Query(None, description="Filter by state"),
    district: Optional[str] = Query(None, description="Filter by district"),
    village: Optional[str] = Query(None, description="Filter by village"),
    db: Session = Depends(get_db)
):
    """Get land use assets as GeoJSON"""
    try:
        # Filter villages if location filters are provided
        village_ids = None
        if state or district or village:
            village_query = db.query(Village)
            if state:
                village_query = village_query.filter(Village.state.ilike(f"%{state}%"))
            if district:
                village_query = village_query.filter(Village.district.ilike(f"%{district}%"))
            if village:
                village_query = village_query.filter(Village.name.ilike(f"%{village}%"))
            
            villages = village_query.all()
            village_ids = [v.id for v in villages]
        
        # Query all assets (for land use classification)
        query = db.query(Asset)
        if village_ids:
            query = query.filter(Asset.village_id.in_(village_ids))
        
        assets = query.all()
        
        return {
            "type": "FeatureCollection",
            "features": [a.to_geojson() for a in assets]
        }
        
    except Exception as e:
        logger.error(f"Get landuse assets error: {e}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to retrieve landuse assets"
        )
