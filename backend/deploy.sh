#!/bin/bash

# Manufacturing Management System - Deployment Script
# This script sets up and starts all microservices

echo "🏭 Manufacturing Management System - Starting Deployment"
echo "========================================================="

# Check if Node.js is installed
if ! command -v node &> /dev/null; then
    echo "❌ Node.js is not installed. Please install Node.js 20 or higher."
    exit 1
fi

# Check Node version
NODE_VERSION=$(node -v | cut -d'v' -f2 | cut -d'.' -f1)
if [ "$NODE_VERSION" -lt 18 ]; then
    echo "❌ Node.js version $NODE_VERSION detected. Please upgrade to Node.js 18 or higher."
    exit 1
fi

echo "✅ Node.js $(node -v) detected"

# Install dependencies
echo "📦 Installing dependencies..."
npm install

# Generate Prisma client
echo "🔄 Generating Prisma client..."
npm run db:generate

# Push database schema
echo "📋 Setting up database schema..."
npm run db:push

# Build all services
echo "🔨 Building all services..."
npm run build

# Start all services in development mode
echo "🚀 Starting all microservices..."
echo ""
echo "Services will be available at:"
echo "  API Gateway:      http://localhost:3000"
echo "  Manufacturing:    http://localhost:3002"
echo "  Production:       http://localhost:3003"
echo "  Inventory:        http://localhost:3004"
echo "  Analytics:        http://localhost:3005"
echo "  Notifications:    http://localhost:3006"
echo ""
echo "Press Ctrl+C to stop all services"
echo ""

npm run dev