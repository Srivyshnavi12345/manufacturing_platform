import express, { Request, Response, NextFunction } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import dotenv from 'dotenv';

// Import routes
import manufacturingRoutes from './routes/manufacturing';
import manufacturingOrderRoutes from './routes/manufacturingOrders';
import workOrderRoutes from './routes/workOrders';
import bomRoutes from './routes/bom';
import qualityRoutes from './routes/quality';

// Load environment variables
dotenv.config({ path: '../../.env' });

const app: express.Application = express();
const PORT = process.env.MANUFACTURING_SERVICE_PORT || 3002;

// Middleware
app.use(helmet());
app.use(cors({
    origin: ['http://localhost:3000', 'http://localhost:8080', 'http://localhost:3010'],
    credentials: true
}));

app.use(morgan('combined'));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// Health check endpoint
app.get('/health', async (req: Request, res: Response) => {
    try {
        res.json({
            status: 'healthy',
            service: 'manufacturing-service',
            timestamp: new Date().toISOString(),
            version: '1.0.0',
            port: PORT
        });
    } catch (error) {
        console.error('Health check failed:', error);
        res.status(503).json({
            status: 'unhealthy',
            service: 'manufacturing-service',
            timestamp: new Date().toISOString(),
            error: error instanceof Error ? error.message : 'Unknown error'
        });
    }
});

// API Routes
app.use('/api/manufacturing', manufacturingRoutes);
app.use('/api/manufacturing-orders', manufacturingOrderRoutes);
app.use('/api/work-orders', workOrderRoutes);
app.use('/api/bom', bomRoutes);
app.use('/api/quality', qualityRoutes);

// Error handling middleware
app.use((error: any, req: Request, res: Response, next: NextFunction) => {
    console.error('Unhandled error in Manufacturing Service:', error);
    res.status(500).json({
        success: false,
        error: 'Internal server error',
        message: 'Something went wrong in the manufacturing service'
    });
});

// 404 handler
app.all('*', (req: Request, res: Response) => {
    res.status(404).json({
        success: false,
        error: 'Route not found',
        message: `The endpoint ${req.method} ${req.path} does not exist`
    });
});

// Graceful shutdown
process.on('SIGTERM', () => {
    console.log('SIGTERM received, shutting down Manufacturing Service gracefully');
    process.exit(0);
});

process.on('SIGINT', () => {
    console.log('SIGINT received, shutting down Manufacturing Service gracefully');
    process.exit(0);
});

// Start server
app.listen(PORT, () => {
    console.log(`🏭 Manufacturing Service started successfully on port ${PORT}`);
    console.log(`📊 Manufacturing API endpoints:`);
    console.log(`   Main Manufacturing API:`);
    console.log(`   - POST   /api/manufacturing/orders      - Create manufacturing order`);
    console.log(`   - GET    /api/manufacturing/orders      - Get manufacturing orders`);
    console.log(`   - PUT    /api/manufacturing/orders/:id  - Update manufacturing order`);
    console.log(`   - DELETE /api/manufacturing/orders/:id  - Delete manufacturing order`);
    console.log(`   - GET    /api/manufacturing/products    - Get products`);
    console.log(`   - GET    /api/manufacturing/boms        - Get BOMs`);
    console.log(`   - GET    /api/manufacturing/work-centers - Get work centers`);
    console.log(`   - GET    /api/manufacturing/analytics   - Get production analytics`);
    console.log(`   - GET    /api/manufacturing/health      - Manufacturing health check`);
    console.log(`   Legacy Routes:`);
    console.log(`   - POST   /api/manufacturing-orders     - Create manufacturing order`);
    console.log(`   - GET    /api/manufacturing-orders     - Get manufacturing orders`);
    console.log(`   - PUT    /api/manufacturing-orders/:id - Update manufacturing order`);
    console.log(`   - DELETE /api/manufacturing-orders/:id - Delete manufacturing order`);
    console.log(`   - GET    /api/manufacturing-orders/analytics - Get production analytics`);
    console.log(`   - POST   /api/work-orders               - Create work order`);
    console.log(`   - GET    /api/work-orders/operator/:id  - Get operator work orders`);
    console.log(`   - PUT    /api/work-orders/:id/status    - Update work order status`);
    console.log(`   - GET    /api/work-orders/analytics     - Get work order analytics`);
    console.log(`   - POST   /api/bom                       - Create BOM entry`);
    console.log(`   - GET    /api/bom/product/:id           - Get BOM for product`);
    console.log(`   - PUT    /api/bom/:id                   - Update BOM entry`);
    console.log(`   - POST   /api/quality                   - Create quality inspection`);
    console.log(`   - PUT    /api/quality/:id               - Update quality inspection`);
    console.log(`   - GET    /api/quality                   - Get quality inspections`);
    console.log(`   - GET    /health                        - Health check`);
    console.log(`🌐 Environment: ${process.env.NODE_ENV || 'development'}`);
    console.log(`⏰ Started at: ${new Date().toISOString()}`);
});

export default app;