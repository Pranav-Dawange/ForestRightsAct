"""
Decision Support System Service for scheme recommendations
"""

import logging
from typing import Dict, Any, List
from datetime import datetime

from app.models.village import Village
from app.models.fra_claim import FRAClaim
from app.models.asset import Asset
from app.models.scheme import Scheme

logger = logging.getLogger(__name__)

class DSSService:
    """Decision Support System for recommending Central Sector Schemes"""
    
    def __init__(self):
        self.scheme_rules = {
            "PM-KISAN": {
                "eligibility": ["agricultural_land", "small_farmer"],
                "priority": 0.8
            },
            "Jal Jeevan Mission": {
                "eligibility": ["water_scarcity", "rural_area"],
                "priority": 0.9
            },
            "MGNREGA": {
                "eligibility": ["rural_area", "employment_need"],
                "priority": 0.7
            },
            "DAJGUA": {
                "eligibility": ["tribal_area", "forest_rights"],
                "priority": 0.95
            }
        }
    
    async def analyze_eligibility(
        self,
        village: Village,
        claim: FRAClaim = None,
        assets: List[Asset] = None,
        available_schemes: List[Scheme] = None
    ) -> Dict[str, Any]:
        """Analyze eligibility for Central Sector Schemes"""
        try:
            logger.info(f"Running DSS analysis for village {village.name}")
            
            # Analyze village characteristics
            village_analysis = self._analyze_village_characteristics(village, assets)
            
            # Analyze claim if provided
            claim_analysis = self._analyze_claim(claim) if claim else {}
            
            # Determine eligible schemes
            eligible_schemes = self._determine_eligible_schemes(
                village_analysis, claim_analysis, available_schemes
            )
            
            # Generate recommendation
            recommendation = self._generate_recommendation(
                village_analysis, claim_analysis, eligible_schemes
            )
            
            # Calculate confidence
            confidence = self._calculate_confidence(village_analysis, claim_analysis)
            
            # Generate reasons and risk factors
            reasons = self._generate_reasons(village_analysis, claim_analysis, eligible_schemes)
            risk_factors = self._identify_risk_factors(village_analysis, claim_analysis)
            
            return {
                "recommendation": recommendation,
                "confidence": confidence,
                "eligible_schemes": eligible_schemes,
                "reasons": reasons,
                "risk_factors": risk_factors,
                "village_analysis": village_analysis,
                "claim_analysis": claim_analysis
            }
            
        except Exception as e:
            logger.error(f"DSS analysis error: {e}")
            return {
                "recommendation": "HOLD",
                "confidence": 0.0,
                "eligible_schemes": [],
                "reasons": ["Analysis failed due to technical error"],
                "risk_factors": ["Unable to complete analysis"]
            }
    
    def _analyze_village_characteristics(self, village: Village, assets: List[Asset]) -> Dict[str, Any]:
        """Analyze village characteristics for scheme eligibility"""
        analysis = {
            "population": village.population,
            "area": village.area_hectares,
            "has_agricultural_land": False,
            "has_water_bodies": False,
            "has_forest_cover": False,
            "water_scarcity": False,
            "tribal_area": False,
            "employment_need": False
        }
        
        if assets:
            # Analyze assets
            asset_types = [asset.asset_type.value for asset in assets]
            analysis["has_agricultural_land"] = "agricultural" in asset_types
            analysis["has_water_bodies"] = "water_body" in asset_types
            analysis["has_forest_cover"] = "forest" in asset_types
            
            # Determine water scarcity
            water_assets = [a for a in assets if a.asset_type.value == "water_body"]
            total_water_area = sum(a.area_hectares for a in water_assets)
            analysis["water_scarcity"] = total_water_area < 1.0  # Less than 1 hectare of water
        
        # Determine if tribal area (based on state/district)
        tribal_states = ["Madhya Pradesh", "Odisha", "Tripura", "Telangana"]
        analysis["tribal_area"] = village.state in tribal_states
        
        # Determine employment need (based on population)
        analysis["employment_need"] = village.population > 1000
        
        return analysis
    
    def _analyze_claim(self, claim: FRAClaim) -> Dict[str, Any]:
        """Analyze FRA claim for scheme eligibility"""
        if not claim:
            return {}
        
        return {
            "claim_type": claim.claim_type.value,
            "status": claim.status.value,
            "area_hectares": claim.area_hectares,
            "blockchain_verified": claim.blockchain_verified,
            "ocr_processed": claim.ocr_processed,
            "ocr_confidence": claim.ocr_confidence,
            "has_forest_rights": claim.claim_type.value in ["ifr", "cfr"]
        }
    
    def _determine_eligible_schemes(
        self,
        village_analysis: Dict[str, Any],
        claim_analysis: Dict[str, Any],
        available_schemes: List[Scheme]
    ) -> List[Dict[str, Any]]:
        """Determine eligible schemes based on analysis"""
        eligible_schemes = []
        
        for scheme in available_schemes or []:
            eligibility_score = 0.0
            eligibility_factors = []
            
            # PM-KISAN eligibility
            if scheme.name == "PM-KISAN":
                if village_analysis.get("has_agricultural_land"):
                    eligibility_score += 0.4
                    eligibility_factors.append("Agricultural land available")
                if claim_analysis.get("area_hectares", 0) > 0:
                    eligibility_score += 0.3
                    eligibility_factors.append("Land area documented")
                if claim_analysis.get("blockchain_verified"):
                    eligibility_score += 0.3
                    eligibility_factors.append("Blockchain verified")
            
            # Jal Jeevan Mission eligibility
            elif scheme.name == "Jal Jeevan Mission":
                if village_analysis.get("water_scarcity"):
                    eligibility_score += 0.5
                    eligibility_factors.append("Water scarcity identified")
                if village_analysis.get("population", 0) > 500:
                    eligibility_score += 0.3
                    eligibility_factors.append("Sufficient population")
                if not village_analysis.get("has_water_bodies"):
                    eligibility_score += 0.2
                    eligibility_factors.append("Limited water infrastructure")
            
            # MGNREGA eligibility
            elif scheme.name == "MGNREGA":
                if village_analysis.get("employment_need"):
                    eligibility_score += 0.4
                    eligibility_factors.append("Employment need identified")
                if village_analysis.get("population", 0) > 1000:
                    eligibility_score += 0.3
                    eligibility_factors.append("Large population")
                if village_analysis.get("tribal_area"):
                    eligibility_score += 0.3
                    eligibility_factors.append("Tribal area priority")
            
            # DAJGUA eligibility
            elif scheme.name == "DAJGUA":
                if village_analysis.get("tribal_area"):
                    eligibility_score += 0.4
                    eligibility_factors.append("Tribal area")
                if claim_analysis.get("has_forest_rights"):
                    eligibility_score += 0.4
                    eligibility_factors.append("Forest rights holder")
                if claim_analysis.get("blockchain_verified"):
                    eligibility_score += 0.2
                    eligibility_factors.append("Verified claim")
            
            # Add scheme if eligible
            if eligibility_score >= 0.5:
                eligible_schemes.append({
                    "scheme": scheme.to_dict(),
                    "eligibility_score": eligibility_score,
                    "eligibility_factors": eligibility_factors,
                    "priority": "High" if eligibility_score >= 0.8 else "Medium" if eligibility_score >= 0.6 else "Low"
                })
        
        # Sort by eligibility score
        eligible_schemes.sort(key=lambda x: x["eligibility_score"], reverse=True)
        
        return eligible_schemes
    
    def _generate_recommendation(
        self,
        village_analysis: Dict[str, Any],
        claim_analysis: Dict[str, Any],
        eligible_schemes: List[Dict[str, Any]]
    ) -> str:
        """Generate overall recommendation"""
        if not eligible_schemes:
            return "HOLD"
        
        # High priority schemes available
        high_priority = [s for s in eligible_schemes if s["priority"] == "High"]
        if high_priority:
            return "APPROVE"
        
        # Medium priority schemes available
        medium_priority = [s for s in eligible_schemes if s["priority"] == "Medium"]
        if medium_priority:
            return "APPROVE"
        
        # Only low priority schemes
        return "HOLD"
    
    def _calculate_confidence(
        self,
        village_analysis: Dict[str, Any],
        claim_analysis: Dict[str, Any]
    ) -> float:
        """Calculate confidence in the recommendation"""
        confidence = 0.5  # Base confidence
        
        # Increase confidence based on data quality
        if claim_analysis.get("blockchain_verified"):
            confidence += 0.2
        if claim_analysis.get("ocr_processed") and claim_analysis.get("ocr_confidence", 0) > 80:
            confidence += 0.2
        if village_analysis.get("population", 0) > 0:
            confidence += 0.1
        
        return min(1.0, confidence)
    
    def _generate_reasons(
        self,
        village_analysis: Dict[str, Any],
        claim_analysis: Dict[str, Any],
        eligible_schemes: List[Dict[str, Any]]
    ) -> List[str]:
        """Generate reasons for the recommendation"""
        reasons = []
        
        if eligible_schemes:
            reasons.append(f"{len(eligible_schemes)} eligible schemes identified")
            
            for scheme in eligible_schemes[:3]:  # Top 3 schemes
                reasons.append(f"Eligible for {scheme['scheme']['name']} ({scheme['priority']} priority)")
        
        if claim_analysis.get("blockchain_verified"):
            reasons.append("Blockchain verification completed")
        
        if village_analysis.get("tribal_area"):
            reasons.append("Located in tribal area with priority schemes")
        
        if village_analysis.get("water_scarcity"):
            reasons.append("Water scarcity identified - water schemes recommended")
        
        return reasons
    
    def _identify_risk_factors(
        self,
        village_analysis: Dict[str, Any],
        claim_analysis: Dict[str, Any]
    ) -> List[str]:
        """Identify risk factors"""
        risk_factors = []
        
        if not claim_analysis.get("blockchain_verified"):
            risk_factors.append("Claim not blockchain verified")
        
        if claim_analysis.get("ocr_confidence", 0) < 70:
            risk_factors.append("Low OCR confidence in document processing")
        
        if village_analysis.get("population", 0) == 0:
            risk_factors.append("Population data missing")
        
        if not village_analysis.get("has_agricultural_land") and not village_analysis.get("has_forest_cover"):
            risk_factors.append("Limited land use data available")
        
        return risk_factors
    
    async def comprehensive_village_analysis(
        self,
        village: Village,
        claims: List[FRAClaim],
        assets: List[Asset],
        schemes: List[Scheme]
    ) -> Dict[str, Any]:
        """Comprehensive analysis of village for DSS"""
        try:
            # Analyze village characteristics
            village_analysis = self._analyze_village_characteristics(village, assets)
            
            # Analyze all claims
            claims_analysis = []
            for claim in claims:
                claim_analysis = self._analyze_claim(claim)
                claims_analysis.append(claim_analysis)
            
            # Determine eligible schemes
            eligible_schemes = self._determine_eligible_schemes(
                village_analysis, {}, schemes
            )
            
            # Generate summary statistics
            summary = {
                "total_claims": len(claims),
                "approved_claims": len([c for c in claims if c.status.value == "approved"]),
                "pending_claims": len([c for c in claims if c.status.value == "pending"]),
                "total_assets": len(assets),
                "eligible_schemes": len(eligible_schemes),
                "recommendation": self._generate_recommendation(village_analysis, {}, eligible_schemes)
            }
            
            return {
                "village": {
                    "id": village.id,
                    "name": village.name,
                    "district": village.district,
                    "state": village.state
                },
                "analysis": village_analysis,
                "claims_analysis": claims_analysis,
                "eligible_schemes": eligible_schemes,
                "summary": summary,
                "generated_at": datetime.utcnow().isoformat()
            }
            
        except Exception as e:
            logger.error(f"Comprehensive village analysis error: {e}")
            return {"error": str(e)}
