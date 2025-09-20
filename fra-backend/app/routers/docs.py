"""
FRA Documents router for OCR and NER processing
"""

from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Form, status
from sqlalchemy.orm import Session
from typing import List, Optional
import logging
import os
import uuid
from datetime import datetime

from app.database import get_db
from app.models.fra_claim import FRAClaim, ClaimStatus, ClaimType
from app.models.village import Village
from app.services.ocr_service import OCRService
from app.services.ner_service import NERService
from app.utils.config import settings

logger = logging.getLogger(__name__)
router = APIRouter()

# Pydantic models
from pydantic import BaseModel

class DocumentUploadResponse(BaseModel):
    file_id: str
    filename: str
    status: str
    message: str

class MetadataExtractionRequest(BaseModel):
    file_id: str
    claim_type: Optional[str] = "ifr"

class MetadataExtractionResponse(BaseModel):
    claim_id: str
    extracted_data: dict
    confidence: float
    status: str

@router.post("/upload", response_model=DocumentUploadResponse)
async def upload_document(
    file: UploadFile = File(...),
    db: Session = Depends(get_db)
):
    """Upload FRA document for processing"""
    try:
        # Validate file
        if not file.filename:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="No file provided"
            )
        
        # Check file extension
        file_ext = os.path.splitext(file.filename)[1].lower()
        if file_ext not in settings.ALLOWED_EXTENSIONS:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"File type {file_ext} not allowed. Allowed types: {settings.ALLOWED_EXTENSIONS}"
            )
        
        # Check file size
        file_content = await file.read()
        if len(file_content) > settings.MAX_FILE_SIZE:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"File too large. Maximum size: {settings.MAX_FILE_SIZE} bytes"
            )
        
        # Create upload directory if it doesn't exist
        os.makedirs(settings.UPLOAD_DIR, exist_ok=True)
        
        # Generate unique filename
        file_id = str(uuid.uuid4())
        filename = f"{file_id}{file_ext}"
        file_path = os.path.join(settings.UPLOAD_DIR, filename)
        
        # Save file
        with open(file_path, "wb") as buffer:
            buffer.write(file_content)
        
        logger.info(f"Document uploaded: {filename}")
        
        return DocumentUploadResponse(
            file_id=file_id,
            filename=filename,
            status="uploaded",
            message="Document uploaded successfully"
        )
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Document upload error: {e}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to upload document"
        )

@router.post("/extract-metadata", response_model=MetadataExtractionResponse)
async def extract_metadata(
    request: MetadataExtractionRequest,
    db: Session = Depends(get_db)
):
    """Extract metadata from uploaded document using OCR and NER"""
    try:
        # Find uploaded file
        file_path = os.path.join(settings.UPLOAD_DIR, f"{request.file_id}.pdf")
        if not os.path.exists(file_path):
            # Try other extensions
            for ext in settings.ALLOWED_EXTENSIONS:
                alt_path = os.path.join(settings.UPLOAD_DIR, f"{request.file_id}{ext}")
                if os.path.exists(alt_path):
                    file_path = alt_path
                    break
            else:
                raise HTTPException(
                    status_code=status.HTTP_404_NOT_FOUND,
                    detail="Uploaded file not found"
                )
        
        # Initialize services
        ocr_service = OCRService()
        ner_service = NERService()
        
        # Perform OCR
        logger.info(f"Starting OCR processing for file: {request.file_id}")
        ocr_result = await ocr_service.process_document(file_path)
        
        if not ocr_result["success"]:
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail=f"OCR processing failed: {ocr_result['error']}"
            )
        
        # Perform NER
        logger.info(f"Starting NER processing for file: {request.file_id}")
        ner_result = await ner_service.extract_entities(ocr_result["text"])
        
        # Create FRA claim record
        claim_id = f"FRA-{datetime.now().strftime('%Y%m%d')}-{str(uuid.uuid4())[:8].upper()}"
        
        # Extract village information
        village_name = ner_result.get("village", "Unknown")
        village = db.query(Village).filter(Village.name.ilike(f"%{village_name}%")).first()
        
        if not village:
            # Create default village if not found
            village = Village(
                name=village_name,
                district=ner_result.get("district", "Unknown"),
                state=ner_result.get("state", "Madhya Pradesh")
            )
            db.add(village)
            db.flush()
        
        # Create FRA claim
        fra_claim = FRAClaim(
            claim_id=claim_id,
            holder_name=ner_result.get("holder_name", "Unknown"),
            father_name=ner_result.get("father_name"),
            address=ner_result.get("address"),
            claim_type=ClaimType(request.claim_type),
            status=ClaimStatus.PENDING,
            village_id=village.id,
            document_url=f"/uploads/{request.file_id}",
            ocr_processed=True,
            ocr_confidence=ocr_result["confidence"],
            ner_extracted=str(ner_result)
        )
        
        db.add(fra_claim)
        db.commit()
        db.refresh(fra_claim)
        
        logger.info(f"FRA claim created: {claim_id}")
        
        return MetadataExtractionResponse(
            claim_id=claim_id,
            extracted_data={
                "holder_name": ner_result.get("holder_name"),
                "village": village_name,
                "district": ner_result.get("district"),
                "state": ner_result.get("state"),
                "area": ner_result.get("area"),
                "coordinates": ner_result.get("coordinates")
            },
            confidence=ocr_result["confidence"],
            status="processed"
        )
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Metadata extraction error: {e}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to extract metadata"
        )

@router.get("/claims")
async def get_claims(
    status: Optional[str] = None,
    village_id: Optional[int] = None,
    limit: int = 100,
    offset: int = 0,
    db: Session = Depends(get_db)
):
    """Get FRA claims with optional filtering"""
    try:
        query = db.query(FRAClaim)
        
        if status:
            query = query.filter(FRAClaim.status == status)
        
        if village_id:
            query = query.filter(FRAClaim.village_id == village_id)
        
        claims = query.offset(offset).limit(limit).all()
        
        return {
            "claims": [claim.to_geojson() for claim in claims],
            "total": query.count(),
            "limit": limit,
            "offset": offset
        }
        
    except Exception as e:
        logger.error(f"Get claims error: {e}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to retrieve claims"
        )
