# 🚀 DEPLOYMENT GUIDE
## Manufacturing Management System

This guide provides step-by-step instructions for deploying the Manufacturing Management System.

## 📋 Prerequisites

### System Requirements
- **Node.js**: Version 18 or higher
- **npm**: Version 8 or higher  
- **Git**: For cloning the repository
- **Internet Connection**: Required for live database and Redis connections

### Cloud Services (Pre-configured)
- ✅ **Supabase PostgreSQL**: Live database with manufacturing schema
- ✅ **Upstash Redis**: Live cache with intelligent strategies
- ✅ **Environment Variables**: Pre-configured for immediate deployment

## 🏗️ PROJECT STRUCTURE

```
odoo_Manufacturing_paltform/
├─ frontend/                    # Frontend application (Future)
├─ backend/                     # Complete backend system
│  ├─ shared/                   # Common utilities & types
│  ├─ prisma/                   # Database schema & migrations  
│  ├─ api-gateway/              # Port 3000 - Authentication & routing
│  ├─ manufacturing-service/    # Port 3002 - MO/BOM management
│  ├─ production-service/       # Port 3003 - Work orders & shop floor
│  ├─ inventory-service/        # Port 3004 - Stock & material planning
│  ├─ analytics-service/        # Port 3005 - KPIs & dashboard metrics
│  ├─ notification-service/     # Port 3006 - Real-time updates
│  ├─ package.json             # Workspace configuration
│  ├─ deploy.sh                # Automated deployment script  
│  └─ .env.example             # Environment template
└─ README.md                   # Project documentation
```

## 🚀 QUICK START (5 Minutes)

### 1. Clone Repository
```bash
git clone <your-repository-url>
cd odoo_Manufacturing_paltform
```

### 2. Navigate to Backend
```bash
cd backend
```

### 3. Install Dependencies
```bash
npm install
```

### 4. Setup Environment
```bash
# Copy environment variables (already configured for live services)
cp .env.example .env

# Note: All database and Redis credentials are pre-configured
# No additional setup required for cloud services
```

### 5. Initialize Database
```bash
# Generate Prisma client
npm run db:generate

# Push schema to live database  
npm run db:push
```

### 6. Start All Services
```bash
# Development mode (all services with hot reload)
npm run dev

# OR use the deployment script
chmod +x deploy.sh
./deploy.sh
```

### 7. Verify Deployment
Visit the following URLs to confirm services are running:

| Service | URL | Status Check |
|---------|-----|-------------|
| API Gateway | http://localhost:3000/health | ✅ Should return `{"status": "healthy"}` |
| Manufacturing | http://localhost:3002/health | ✅ Should return service status |
| Production | http://localhost:3003/health | ✅ Should return service status |
| Inventory | http://localhost:3004/health | ✅ Should return service status |
| Analytics | http://localhost:3005/health | ✅ Should return service status |
| Notifications | http://localhost:3006/health | ✅ Should return client count |

## 🔧 PRODUCTION DEPLOYMENT

### Environment Configuration
```bash
# Update production settings
NODE_ENV=production
API_GATEWAY_PORT=3000
FRONTEND_URL=https://your-production-domain.com
CORS_ORIGIN=https://your-production-domain.com
```

### Using PM2 (Recommended)
```bash
# Install PM2 globally
npm install -g pm2

# Build all services
npm run build

# Start with PM2
pm2 start ecosystem.config.js

# Monitor services
pm2 monit

# View logs
pm2 logs
```

### Using Docker
```bash
# Build Docker images
docker-compose build

# Start all services
docker-compose up -d

# View logs
docker-compose logs -f
```

## 📊 MONITORING & HEALTH CHECKS

### Service Health Endpoints
```bash
# Check all services
curl http://localhost:3000/health  # API Gateway
curl http://localhost:3002/health  # Manufacturing
curl http://localhost:3003/health  # Production
curl http://localhost:3004/health  # Inventory
curl http://localhost:3005/health  # Analytics
curl http://localhost:3006/health  # Notifications
```

### Database Health
```bash
# Check database connectivity
npm run db:studio

# View database in browser at: http://localhost:5555
```

### Redis Health
```bash
# Test Redis connection
npm run cache:test
```

## 🔐 SECURITY CONSIDERATIONS

### JWT Configuration
- Default secrets provided for development
- **IMPORTANT**: Change JWT secrets in production
- Token expiration: 24 hours
- Refresh token rotation enabled

### Database Security
- Connection string uses SSL encryption
- Row-level security policies implemented
- Audit trail for all manufacturing operations

### API Security
- Rate limiting: 1000 requests per 15 minutes
- CORS configured for specific origins
- Helmet.js for security headers
- Input validation with Zod schemas

## 🚨 TROUBLESHOOTING

### Common Issues

#### Port Already in Use
```bash
# Find process using port
netstat -tulpn | grep :3000

# Kill process
kill -9 <process-id>

# Or use different ports in .env file
```

#### Database Connection Failed
```bash
# Verify DATABASE_URL in .env
echo $DATABASE_URL

# Test connection
npm run db:push
```

#### Redis Connection Failed  
```bash
# Verify REDIS_URL in .env
echo $REDIS_URL

# Test Redis connection
redis-cli -u $REDIS_URL ping
```

#### Build Failures
```bash
# Clean node_modules and reinstall
rm -rf node_modules package-lock.json
npm install

# Clear TypeScript cache
npm run build:clean
```

## 📈 PERFORMANCE OPTIMIZATION

### Recommended Production Settings
```bash
NODE_ENV=production
NODE_OPTIONS="--max-old-space-size=4096"
UV_THREADPOOL_SIZE=128
```

### Database Connection Pooling
- Max connections: 20
- Min connections: 5  
- Connection timeout: 60 seconds

### Redis Caching Strategy
- Dashboard metrics: 30 second TTL
- BOM explosions: 5 minute TTL
- Work center capacity: 1 hour TTL
- Stock levels: Real-time updates

## 🔄 UPDATES & MAINTENANCE

### Updating the System
```bash
# Pull latest changes
git pull origin main

# Install new dependencies
npm install

# Update database schema
npm run db:push

# Rebuild services
npm run build

# Restart services
pm2 restart all
```

### Database Migrations
```bash
# Create migration
npx prisma migrate dev --name add_new_feature

# Deploy to production
npx prisma migrate deploy
```

### Backup & Recovery
```bash
# Database backup (Supabase provides automated backups)
# Redis backup (Upstash provides point-in-time recovery)

# Manual backup
pg_dump $DATABASE_URL > backup.sql
```

## 📞 SUPPORT

### Log Locations
- Service logs: `./logs/` directory
- PM2 logs: `~/.pm2/logs/`
- System logs: `/var/log/`

### Debug Mode
```bash
# Enable debug logging
LOG_LEVEL=debug npm run dev
```

### Performance Monitoring
- Service health checks every 30 seconds
- Database query performance tracking
- Redis cache hit/miss ratios
- WebSocket connection monitoring

---

## ✅ DEPLOYMENT CHECKLIST

- [ ] Node.js 18+ installed
- [ ] Repository cloned
- [ ] Dependencies installed (`npm install`)
- [ ] Environment configured (`.env` file)
- [ ] Database initialized (`npm run db:push`)
- [ ] All services started (`npm run dev`)
- [ ] Health checks passing (all `/health` endpoints)
- [ ] WebSocket connections working
- [ ] Authentication working (JWT tokens)
- [ ] Real-time updates functioning
- [ ] Performance monitoring active

**System is ready for production use! 🎉**