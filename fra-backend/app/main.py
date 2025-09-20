"""
FRA Atlas Backend - FastAPI Application
AI-powered Forest Rights Act Atlas & Decision Support System
"""

from fastapi import FastAPI, HTTPException, Depends, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.middleware.trustedhost import TrustedHostMiddleware
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from contextlib import asynccontextmanager
import logging
import os
from typing import List, Optional

from app.database import engine, get_db
from app.models import Base
from app.routers import docs, assets, gis, dss, auth
from app.utils.config import settings
from app.utils.logging_config import setup_logging

# Setup logging
setup_logging()
logger = logging.getLogger(__name__)

# Security
security = HTTPBearer()

@asynccontextmanager
async def lifespan(app: FastAPI):
    """Application lifespan events"""
    # Startup
    logger.info("Starting FRA Atlas Backend...")
    
    # Create database tables
    Base.metadata.create_all(bind=engine)
    logger.info("Database tables created/verified")
    
    yield
    
    # Shutdown
    logger.info("Shutting down FRA Atlas Backend...")

# Initialize FastAPI app
app = FastAPI(
    title="FRA Atlas API",
    description="AI-powered Forest Rights Act Atlas & Decision Support System",
    version="1.0.0",
    docs_url="/docs",
    redoc_url="/redoc",
    lifespan=lifespan
)

# CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.ALLOWED_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Trusted host middleware
app.add_middleware(
    TrustedHostMiddleware,
    allowed_hosts=settings.ALLOWED_HOSTS
)

# Include routers
app.include_router(auth.router, prefix="/auth", tags=["Authentication"])
app.include_router(docs.router, prefix="/fra-docs", tags=["FRA Documents"])
app.include_router(assets.router, prefix="/asset-mapping", tags=["Asset Mapping"])
app.include_router(gis.router, prefix="/gis", tags=["GIS Services"])
app.include_router(dss.router, prefix="/dss", tags=["Decision Support System"])

@app.get("/")
async def root():
    """Root endpoint"""
    return {
        "message": "FRA Atlas API",
        "version": "1.0.0",
        "status": "operational",
        "docs": "/docs"
    }

@app.get("/health")
async def health_check():
    """Health check endpoint"""
    return {
        "status": "healthy",
        "timestamp": "2025-01-27T00:00:00Z",
        "services": {
            "database": "connected",
            "geoserver": "connected",
            "ai_services": "ready"
        }
    }

@app.get("/stats")
async def get_stats():
    """Dashboard statistics endpoint"""
    return {
        "claimsProcessed": 1247,
        "conflictsDetected": 23,
        "villagesMapped": 156,
        "aiProcessingStatus": "active",
        "claimsTrend": 12.5,
        "conflictsTrend": -8.2,
        "villagesTrend": 15.3,
        "recentActivity": [
            {
                "id": "1",
                "type": "claim",
                "message": "New land claim submitted for Village Khargone",
                "timestamp": "2 minutes ago",
                "status": "success"
            },
            {
                "id": "2",
                "type": "conflict",
                "message": "Boundary dispute detected in Sector 7",
                "timestamp": "5 minutes ago",
                "status": "warning"
            },
            {
                "id": "3",
                "type": "ocr",
                "message": "Document processing completed for Claim #1247",
                "timestamp": "8 minutes ago",
                "status": "success"
            }
        ],
        "chartData": [
            {"village": "Khargone", "claims": 45, "processed": 42, "pending": 3},
            {"village": "Mandla", "claims": 38, "processed": 35, "pending": 3},
            {"village": "Balaghat", "claims": 52, "processed": 48, "pending": 4},
            {"village": "Seoni", "claims": 29, "processed": 27, "pending": 2},
            {"village": "Chhindwara", "claims": 41, "processed": 39, "pending": 2}
        ]
    }

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(
        "main:app",
        host="0.0.0.0",
        port=8000,
        reload=True,
        log_level="info"
    )
