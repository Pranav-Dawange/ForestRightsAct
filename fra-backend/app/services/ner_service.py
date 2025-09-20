"""
Named Entity Recognition Service for extracting structured data from FRA documents
"""

import logging
import re
import json
from typing import Dict, Any, List
import spacy
from datetime import datetime

logger = logging.getLogger(__name__)

class NERService:
    """NER service for extracting entities from FRA document text"""
    
    def __init__(self):
        try:
            # Try to load spaCy model
            self.nlp = spacy.load("en_core_web_sm")
        except OSError:
            logger.warning("spaCy model not found, using fallback NER")
            self.nlp = None
    
    async def extract_entities(self, text: str) -> Dict[str, Any]:
        """Extract named entities from text"""
        try:
            logger.info("Starting NER processing")
            
            if self.nlp:
                entities = await self._extract_with_spacy(text)
            else:
                entities = await self._extract_with_regex(text)
            
            # Post-process and structure the entities
            structured_data = self._structure_entities(entities, text)
            
            logger.info(f"NER processing completed. Extracted {len(structured_data)} entities")
            
            return structured_data
            
        except Exception as e:
            logger.error(f"NER processing error: {e}")
            return self._get_fallback_entities(text)
    
    async def _extract_with_spacy(self, text: str) -> Dict[str, List[str]]:
        """Extract entities using spaCy"""
        doc = self.nlp(text)
        
        entities = {
            "PERSON": [],
            "ORG": [],
            "GPE": [],  # Geopolitical entities (countries, cities, states)
            "LOC": [],  # Non-GPE locations
            "MONEY": [],
            "DATE": [],
            "CARDINAL": []  # Numerals
        }
        
        for ent in doc.ents:
            if ent.label_ in entities:
                entities[ent.label_].append(ent.text.strip())
        
        return entities
    
    async def _extract_with_regex(self, text: str) -> Dict[str, List[str]]:
        """Fallback NER using regex patterns"""
        entities = {
            "PERSON": [],
            "ORG": [],
            "GPE": [],
            "LOC": [],
            "MONEY": [],
            "DATE": [],
            "CARDINAL": []
        }
        
        # Extract names (capitalized words)
        name_pattern = r'\b[A-Z][a-z]+ [A-Z][a-z]+\b'
        entities["PERSON"] = re.findall(name_pattern, text)
        
        # Extract locations (common Indian place patterns)
        location_pattern = r'\b[A-Z][a-z]+(?: [A-Z][a-z]+)*\b'
        potential_locations = re.findall(location_pattern, text)
        
        # Filter for likely locations
        location_keywords = ['village', 'district', 'state', 'taluka', 'block', 'panchayat']
        for loc in potential_locations:
            if any(keyword in text.lower() for keyword in location_keywords):
                entities["LOC"].append(loc)
        
        # Extract money amounts
        money_pattern = r'₹?\s*\d+(?:,\d{3})*(?:\.\d{2})?'
        entities["MONEY"] = re.findall(money_pattern, text)
        
        # Extract dates
        date_pattern = r'\b\d{1,2}[/-]\d{1,2}[/-]\d{2,4}\b|\b\d{1,2}\s+(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\s+\d{2,4}\b'
        entities["DATE"] = re.findall(date_pattern, text)
        
        # Extract numbers
        number_pattern = r'\b\d+(?:\.\d+)?\s*(?:hectare|acre|sq\.?\s*km|sq\.?\s*m)\b'
        entities["CARDINAL"] = re.findall(number_pattern, text, re.IGNORECASE)
        
        return entities
    
    def _structure_entities(self, entities: Dict[str, List[str]], text: str) -> Dict[str, Any]:
        """Structure extracted entities into FRA-specific format"""
        structured = {
            "holder_name": "",
            "father_name": "",
            "village": "",
            "district": "",
            "state": "",
            "area": "",
            "coordinates": None,
            "address": "",
            "phone": "",
            "raw_entities": entities
        }
        
        # Extract holder name (first person name)
        if entities["PERSON"]:
            structured["holder_name"] = entities["PERSON"][0]
            if len(entities["PERSON"]) > 1:
                structured["father_name"] = entities["PERSON"][1]
        
        # Extract location information
        if entities["LOC"]:
            # Try to identify village, district, state
            locations = entities["LOC"]
            for loc in locations:
                if "village" in text.lower() and loc.lower() in text.lower():
                    structured["village"] = loc
                elif "district" in text.lower() and loc.lower() in text.lower():
                    structured["district"] = loc
                elif "state" in text.lower() and loc.lower() in text.lower():
                    structured["state"] = loc
        
        # Extract area information
        if entities["CARDINAL"]:
            structured["area"] = entities["CARDINAL"][0]
        
        # Extract phone number
        phone_pattern = r'\b\d{10}\b|\b\d{3}[-.]?\d{3}[-.]?\d{4}\b'
        phone_match = re.search(phone_pattern, text)
        if phone_match:
            structured["phone"] = phone_match.group()
        
        # Set default values if not found
        if not structured["state"]:
            structured["state"] = "Madhya Pradesh"  # Default state
        if not structured["district"]:
            structured["district"] = "Unknown"
        if not structured["village"]:
            structured["village"] = "Unknown"
        
        return structured
    
    def _get_fallback_entities(self, text: str) -> Dict[str, Any]:
        """Fallback entity extraction when NER fails"""
        return {
            "holder_name": "Unknown",
            "father_name": "",
            "village": "Unknown",
            "district": "Unknown",
            "state": "Madhya Pradesh",
            "area": "",
            "coordinates": None,
            "address": "",
            "phone": "",
            "raw_entities": {}
        }
