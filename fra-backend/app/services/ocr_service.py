"""
OCR Service for processing FRA documents
"""

import logging
import os
import asyncio
from typing import Dict, Any
import pytesseract
from PIL import Image
import fitz  # PyMuPDF for PDF processing
import io

logger = logging.getLogger(__name__)

class OCRService:
    """OCR service for extracting text from FRA documents"""
    
    def __init__(self):
        self.tesseract_path = "/usr/bin/tesseract"
        if os.path.exists(self.tesseract_path):
            pytesseract.pytesseract.tesseract_cmd = self.tesseract_path
    
    async def process_document(self, file_path: str) -> Dict[str, Any]:
        """Process document and extract text using OCR"""
        try:
            logger.info(f"Starting OCR processing for: {file_path}")
            
            # Determine file type
            file_ext = os.path.splitext(file_path)[1].lower()
            
            if file_ext == '.pdf':
                text = await self._process_pdf(file_path)
            elif file_ext in ['.jpg', '.jpeg', '.png', '.tiff']:
                text = await self._process_image(file_path)
            else:
                raise ValueError(f"Unsupported file type: {file_ext}")
            
            # Calculate confidence (mock for now)
            confidence = min(95, max(60, len(text) / 100))
            
            logger.info(f"OCR processing completed. Extracted {len(text)} characters")
            
            return {
                "success": True,
                "text": text,
                "confidence": confidence,
                "file_path": file_path
            }
            
        except Exception as e:
            logger.error(f"OCR processing error: {e}")
            return {
                "success": False,
                "error": str(e),
                "text": "",
                "confidence": 0
            }
    
    async def _process_pdf(self, file_path: str) -> str:
        """Extract text from PDF file"""
        try:
            doc = fitz.open(file_path)
            text = ""
            
            for page_num in range(doc.page_count):
                page = doc[page_num]
                # Convert PDF page to image
                pix = page.get_pixmap()
                img_data = pix.tobytes("png")
                
                # Process image with OCR
                image = Image.open(io.BytesIO(img_data))
                page_text = pytesseract.image_to_string(image, lang='eng')
                text += page_text + "\n"
            
            doc.close()
            return text.strip()
            
        except Exception as e:
            logger.error(f"PDF processing error: {e}")
            # Fallback: try to extract text directly from PDF
            try:
                doc = fitz.open(file_path)
                text = ""
                for page in doc:
                    text += page.get_text()
                doc.close()
                return text.strip()
            except:
                raise e
    
    async def _process_image(self, file_path: str) -> str:
        """Extract text from image file"""
        try:
            image = Image.open(file_path)
            text = pytesseract.image_to_string(image, lang='eng')
            return text.strip()
            
        except Exception as e:
            logger.error(f"Image processing error: {e}")
            raise e
    
    def _calculate_confidence(self, text: str) -> float:
        """Calculate OCR confidence based on text quality"""
        if not text:
            return 0.0
        
        # Simple confidence calculation based on text length and character patterns
        confidence = 0.5
        
        # Increase confidence for longer text
        if len(text) > 100:
            confidence += 0.2
        
        # Increase confidence for common FRA document patterns
        fra_keywords = ['claim', 'village', 'forest', 'land', 'patta', 'holder', 'hectare']
        keyword_count = sum(1 for keyword in fra_keywords if keyword.lower() in text.lower())
        confidence += min(0.3, keyword_count * 0.05)
        
        return min(1.0, confidence)
