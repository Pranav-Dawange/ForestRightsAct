"""
Database models for FRA Atlas
"""

from .village import Village
from .fra_claim import FRAClaim
from .asset import Asset
from .scheme import Scheme
from .user import User

__all__ = ["Village", "FRAClaim", "Asset", "Scheme", "User"]
