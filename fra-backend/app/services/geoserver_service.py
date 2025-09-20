"""
GeoServer integration service
"""

import logging
import requests
from typing import Dict, Any, Optional
import json

from app.utils.config import settings

logger = logging.getLogger(__name__)

class GeoServerService:
    """Service for integrating with GeoServer"""
    
    def __init__(self):
        self.base_url = settings.GEOSERVER_URL
        self.username = settings.GEOSERVER_USER
        self.password = settings.GEOSERVER_PASSWORD
        self.workspace = "fra_atlas"
    
    async def create_workspace(self) -> bool:
        """Create GeoServer workspace"""
        try:
            url = f"{self.base_url}/rest/workspaces"
            data = {"workspace": {"name": self.workspace}}
            
            response = requests.post(
                url,
                json=data,
                auth=(self.username, self.password),
                headers={"Content-Type": "application/json"}
            )
            
            if response.status_code in [200, 201]:
                logger.info(f"Workspace {self.workspace} created successfully")
                return True
            else:
                logger.warning(f"Workspace creation failed: {response.status_code}")
                return False
                
        except Exception as e:
            logger.error(f"Workspace creation error: {e}")
            return False
    
    async def create_datastore(self, datastore_name: str, connection_params: Dict[str, str]) -> bool:
        """Create PostGIS datastore in GeoServer"""
        try:
            url = f"{self.base_url}/rest/workspaces/{self.workspace}/datastores"
            
            data = {
                "dataStore": {
                    "name": datastore_name,
                    "type": "PostGIS",
                    "enabled": True,
                    "connectionParameters": {
                        "host": connection_params.get("host", "localhost"),
                        "port": connection_params.get("port", "5432"),
                        "database": connection_params.get("database", "fra_atlas"),
                        "user": connection_params.get("user", "fra_user"),
                        "passwd": connection_params.get("password", "fra_password"),
                        "dbtype": "postgis"
                    }
                }
            }
            
            response = requests.post(
                url,
                json=data,
                auth=(self.username, self.password),
                headers={"Content-Type": "application/json"}
            )
            
            if response.status_code in [200, 201]:
                logger.info(f"Datastore {datastore_name} created successfully")
                return True
            else:
                logger.warning(f"Datastore creation failed: {response.status_code}")
                return False
                
        except Exception as e:
            logger.error(f"Datastore creation error: {e}")
            return False
    
    async def publish_layer(self, layer_name: str, datastore_name: str, table_name: str) -> bool:
        """Publish a layer from PostGIS table"""
        try:
            url = f"{self.base_url}/rest/workspaces/{self.workspace}/datastores/{datastore_name}/featuretypes"
            
            data = {
                "featureType": {
                    "name": layer_name,
                    "nativeName": table_name,
                    "title": layer_name.replace("_", " ").title(),
                    "enabled": True,
                    "srs": "EPSG:4326"
                }
            }
            
            response = requests.post(
                url,
                json=data,
                auth=(self.username, self.password),
                headers={"Content-Type": "application/json"}
            )
            
            if response.status_code in [200, 201]:
                logger.info(f"Layer {layer_name} published successfully")
                return True
            else:
                logger.warning(f"Layer publishing failed: {response.status_code}")
                return False
                
        except Exception as e:
            logger.error(f"Layer publishing error: {e}")
            return False
    
    async def get_layer_info(self, layer_name: str) -> Optional[Dict[str, Any]]:
        """Get information about a published layer"""
        try:
            url = f"{self.base_url}/rest/workspaces/{self.workspace}/layers/{layer_name}"
            
            response = requests.get(
                url,
                auth=(self.username, self.password),
                headers={"Accept": "application/json"}
            )
            
            if response.status_code == 200:
                return response.json()
            else:
                logger.warning(f"Layer info retrieval failed: {response.status_code}")
                return None
                
        except Exception as e:
            logger.error(f"Layer info retrieval error: {e}")
            return None
    
    async def get_layer_capabilities(self, layer_name: str) -> Optional[str]:
        """Get WMS capabilities for a layer"""
        try:
            url = f"{self.base_url}/wms"
            params = {
                "service": "WMS",
                "version": "1.3.0",
                "request": "GetCapabilities"
            }
            
            response = requests.get(url, params=params, auth=(self.username, self.password))
            
            if response.status_code == 200:
                return response.text
            else:
                logger.warning(f"WMS capabilities retrieval failed: {response.status_code}")
                return None
                
        except Exception as e:
            logger.error(f"WMS capabilities retrieval error: {e}")
            return None
    
    async def get_feature_info(
        self, 
        layer_name: str, 
        x: float, 
        y: float, 
        bbox: str,
        width: int = 256,
        height: int = 256
    ) -> Optional[Dict[str, Any]]:
        """Get feature information at a point"""
        try:
            url = f"{self.base_url}/wms"
            params = {
                "service": "WMS",
                "version": "1.3.0",
                "request": "GetFeatureInfo",
                "layers": f"{self.workspace}:{layer_name}",
                "bbox": bbox,
                "width": width,
                "height": height,
                "query_layers": f"{self.workspace}:{layer_name}",
                "info_format": "application/json",
                "x": int(x),
                "y": int(y)
            }
            
            response = requests.get(url, params=params, auth=(self.username, self.password))
            
            if response.status_code == 200:
                return response.json()
            else:
                logger.warning(f"Feature info retrieval failed: {response.status_code}")
                return None
                
        except Exception as e:
            logger.error(f"Feature info retrieval error: {e}")
            return None
    
    async def setup_fra_layers(self) -> bool:
        """Setup all FRA Atlas layers in GeoServer"""
        try:
            # Create workspace
            await self.create_workspace()
            
            # Create datastore
            datastore_params = {
                "host": settings.POSTGRES_HOST,
                "port": str(settings.POSTGRES_PORT),
                "database": settings.POSTGRES_DB,
                "user": settings.POSTGRES_USER,
                "password": settings.POSTGRES_PASSWORD
            }
            
            await self.create_datastore("fra_postgis", datastore_params)
            
            # Publish layers
            layers = [
                ("villages", "villages"),
                ("fra_claims", "fra_claims"),
                ("assets", "assets")
            ]
            
            for layer_name, table_name in layers:
                await self.publish_layer(layer_name, "fra_postgis", table_name)
            
            logger.info("FRA Atlas layers setup completed")
            return True
            
        except Exception as e:
            logger.error(f"FRA layers setup error: {e}")
            return False
