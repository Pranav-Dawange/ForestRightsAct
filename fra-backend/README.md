# FRA Atlas Backend

AI-powered Forest Rights Act Atlas & Decision Support System Backend

## Overview

This is the backend service for the FRA Atlas project, providing:
- OCR and NER processing for FRA documents
- Satellite imagery analysis for asset mapping
- GIS services with PostGIS and GeoServer
- Decision Support System for Central Sector Scheme recommendations

## Tech Stack

- **Framework**: FastAPI (Python)
- **Database**: PostgreSQL with PostGIS
- **GIS**: GeoServer
- **AI/ML**: Tesseract OCR, spaCy NER, Custom satellite analysis
- **Authentication**: JWT
- **Deployment**: Docker & Docker Compose

## Quick Start

### Prerequisites

- Docker and Docker Compose
- Git

### Local Development

1. **Clone and setup**:
   ```bash
   git clone <repository-url>
   cd fra-backend
   cp env.example .env
   ```

2. **Start services**:
   ```bash
   docker-compose up -d
   ```

3. **Verify services**:
   - Backend API: http://localhost:8000/docs
   - GeoServer: http://localhost:8080/geoserver
   - Database: localhost:5432

### API Endpoints

#### Authentication
- `POST /auth/login` - User login
- `GET /auth/me` - Get current user
- `POST /auth/logout` - User logout

#### FRA Documents
- `POST /fra-docs/upload` - Upload FRA document
- `POST /fra-docs/extract-metadata` - OCR + NER processing
- `GET /fra-docs/claims` - Get FRA claims

#### Asset Mapping
- `POST /asset-mapping/run?village_id=123` - Run satellite AI analysis
- `GET /asset-mapping/village/{village_id}` - Get village assets
- `GET /asset-mapping/statistics` - Asset statistics

#### GIS Services
- `GET /gis/layers` - Get all map layers
- `GET /gis/villages` - Get villages as GeoJSON
- `GET /gis/claims` - Get claims as GeoJSON
- `GET /gis/water` - Get water assets
- `GET /gis/forest` - Get forest assets
- `GET /gis/landuse` - Get land use data

#### Decision Support System
- `POST /dss/recommend` - Get scheme recommendations
- `GET /dss/schemes` - Get available schemes
- `GET /dss/analysis/{village_id}` - Village analysis

### Database Schema

#### Core Tables
- `villages` - Village information with PostGIS geometry
- `fra_claims` - FRA claims with status and verification
- `assets` - Satellite-derived asset classifications
- `schemes` - Central Sector Schemes
- `users` - User authentication

### AI Services

#### OCR Service
- Processes PDF and image documents
- Extracts text using Tesseract
- Calculates confidence scores

#### NER Service
- Extracts entities using spaCy
- Identifies names, locations, dates
- Structures FRA-specific data

#### Satellite AI Service
- Classifies land use from satellite imagery
- Detects water bodies, agricultural areas
- Generates asset polygons

#### DSS Service
- Analyzes eligibility for schemes
- Recommends PM-KISAN, Jal Jeevan, MGNREGA, DAJGUA
- Calculates confidence and risk factors

### Development

#### Setup Development Environment
```bash
# Install Python dependencies
pip install -r requirements.txt

# Download spaCy model
python -m spacy download en_core_web_sm

# Run database migrations
alembic upgrade head

# Start development server
uvicorn app.main:app --reload
```

#### Testing
```bash
# Run tests
pytest

# Run with coverage
pytest --cov=app
```

#### Code Quality
```bash
# Format code
black app/

# Lint code
flake8 app/

# Type checking
mypy app/
```

### Production Deployment

#### Docker Deployment
```bash
# Build and start
docker-compose -f docker-compose.prod.yml up -d

# Scale backend
docker-compose -f docker-compose.prod.yml up -d --scale backend=3
```

#### Cloud Deployment

**AWS/GCP Setup**:
1. Deploy PostgreSQL with PostGIS (RDS/Cloud SQL)
2. Deploy GeoServer on ECS/GKE
3. Deploy FastAPI backend on ECS/GKE
4. Configure load balancer and SSL

**Environment Variables**:
```bash
DATABASE_URL=postgresql://user:pass@host:5432/db
GEOSERVER_URL=https://your-geoserver.com/geoserver
SECRET_KEY=your-production-secret-key
ALLOWED_ORIGINS=["https://your-frontend.com"]
```

### Monitoring and Logging

- **Logs**: Structured logging to `logs/fra_atlas.log`
- **Health Checks**: `/health` endpoint
- **Metrics**: Built-in FastAPI metrics
- **Error Tracking**: Comprehensive error handling

### API Documentation

- **Swagger UI**: http://localhost:8000/docs
- **ReDoc**: http://localhost:8000/redoc
- **OpenAPI Schema**: http://localhost:8000/openapi.json

### Troubleshooting

#### Common Issues

1. **Database Connection**:
   ```bash
   # Check PostgreSQL status
   docker-compose logs postgres
   
   # Test connection
   docker-compose exec postgres psql -U fra_user -d fra_atlas
   ```

2. **GeoServer Issues**:
   ```bash
   # Check GeoServer logs
   docker-compose logs geoserver
   
   # Access GeoServer admin
   # http://localhost:8080/geoserver (admin/geoserver)
   ```

3. **AI Services**:
   ```bash
   # Check Tesseract installation
   docker-compose exec backend tesseract --version
   
   # Check spaCy model
   docker-compose exec backend python -c "import spacy; spacy.load('en_core_web_sm')"
   ```

### Contributing

1. Fork the repository
2. Create feature branch
3. Make changes with tests
4. Submit pull request

### License

This project is licensed under the MIT License.

### Support

For issues and questions:
- Create GitHub issue
- Contact: fra-atlas-support@example.com
