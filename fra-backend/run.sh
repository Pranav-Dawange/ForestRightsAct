#!/bin/bash

# FRA Atlas Backend Startup Script

echo "🚀 Starting FRA Atlas Backend..."

# Check if Docker is running
if ! docker info > /dev/null 2>&1; then
    echo "❌ Docker is not running. Please start Docker first."
    exit 1
fi

# Check if docker-compose is available
if ! command -v docker-compose &> /dev/null; then
    echo "❌ docker-compose is not installed. Please install docker-compose first."
    exit 1
fi

# Create necessary directories
echo "📁 Creating directories..."
mkdir -p uploads logs

# Copy environment file if it doesn't exist
if [ ! -f .env ]; then
    echo "📋 Creating .env file from template..."
    cp env.example .env
    echo "⚠️  Please update .env file with your configuration before running again."
    exit 1
fi

# Start services
echo "🐳 Starting Docker services..."
docker-compose up -d

# Wait for services to be ready
echo "⏳ Waiting for services to be ready..."
sleep 30

# Check service health
echo "🔍 Checking service health..."

# Check PostgreSQL
if docker-compose exec -T postgres pg_isready -U fra_user -d fra_atlas > /dev/null 2>&1; then
    echo "✅ PostgreSQL is ready"
else
    echo "❌ PostgreSQL is not ready"
fi

# Check GeoServer
if curl -f http://localhost:8080/geoserver/ > /dev/null 2>&1; then
    echo "✅ GeoServer is ready"
else
    echo "❌ GeoServer is not ready"
fi

# Check Backend
if curl -f http://localhost:8000/health > /dev/null 2>&1; then
    echo "✅ Backend API is ready"
else
    echo "❌ Backend API is not ready"
fi

echo ""
echo "🎉 FRA Atlas Backend is starting up!"
echo ""
echo "📊 Service URLs:"
echo "   Backend API: http://localhost:8000"
echo "   API Docs: http://localhost:8000/docs"
echo "   GeoServer: http://localhost:8080/geoserver"
echo "   Database: localhost:5432"
echo ""
echo "🔑 Default credentials:"
echo "   GeoServer: admin/geoserver"
echo "   Database: fra_user/fra_password"
echo ""
echo "📝 To view logs:"
echo "   docker-compose logs -f backend"
echo "   docker-compose logs -f postgres"
echo "   docker-compose logs -f geoserver"
echo ""
echo "🛑 To stop services:"
echo "   docker-compose down"
echo ""
