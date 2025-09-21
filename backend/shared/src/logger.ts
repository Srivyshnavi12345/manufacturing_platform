import winston from 'winston';

// Create winston logger instance
const logger = winston.createLogger({
  level: process.env.LOG_LEVEL || 'info',
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.errors({ stack: true }),
    process.env.LOG_FORMAT === 'json' 
      ? winston.format.json()
      : winston.format.combine(
          winston.format.colorize(),
          winston.format.simple()
        )
  ),
  defaultMeta: { 
    service: process.env.SERVICE_NAME || 'manufacturing-system',
    environment: process.env.NODE_ENV || 'development'
  },
  transports: [
    new winston.transports.Console(),
    new winston.transports.File({ 
      filename: 'logs/error.log', 
      level: 'error' 
    }),
    new winston.transports.File({ 
      filename: 'logs/combined.log' 
    })
  ]
});

// Add production-specific transports
if (process.env.NODE_ENV === 'production') {
  logger.add(new winston.transports.File({
    filename: 'logs/production.log',
    level: 'info'
  }));
}

// Manufacturing domain-specific logging methods
export class ManufacturingLogger {
  private static instance: ManufacturingLogger;
  private logger: winston.Logger;

  private constructor() {
    this.logger = logger;
  }

  public static getInstance(): ManufacturingLogger {
    if (!ManufacturingLogger.instance) {
      ManufacturingLogger.instance = new ManufacturingLogger();
    }
    return ManufacturingLogger.instance;
  }

  // Manufacturing Order Logging
  public logManufacturingOrderCreated(orderId: string, productId: string, quantity: number, userId: string) {
    this.logger.info('Manufacturing Order Created', {
      event: 'MO_CREATED',
      manufacturing_order_id: orderId,
      product_id: productId,
      quantity_to_produce: quantity,
      created_by: userId,
      timestamp: new Date().toISOString()
    });
  }

  public logManufacturingOrderStateChanged(orderId: string, fromState: string, toState: string, userId: string) {
    this.logger.info('Manufacturing Order State Changed', {
      event: 'MO_STATE_CHANGED',
      manufacturing_order_id: orderId,
      from_state: fromState,
      to_state: toState,
      changed_by: userId,
      timestamp: new Date().toISOString()
    });
  }

  // Work Order Logging
  public logWorkOrderStarted(workOrderId: string, operatorId: string, workCenterId: string) {
    this.logger.info('Work Order Started', {
      event: 'WO_STARTED',
      work_order_id: workOrderId,
      operator_id: operatorId,
      work_center_id: workCenterId,
      timestamp: new Date().toISOString()
    });
  }

  public logWorkOrderCompleted(workOrderId: string, operatorId: string, actualDuration: number) {
    this.logger.info('Work Order Completed', {
      event: 'WO_COMPLETED',
      work_order_id: workOrderId,
      operator_id: operatorId,
      actual_duration_minutes: actualDuration,
      timestamp: new Date().toISOString()
    });
  }

  // Inventory Logging
  public logMaterialConsumption(productId: string, quantity: number, workOrderId: string, cost: number) {
    this.logger.info('Material Consumed', {
      event: 'MATERIAL_CONSUMED',
      product_id: productId,
      quantity_consumed: quantity,
      work_order_id: workOrderId,
      total_cost: cost,
      timestamp: new Date().toISOString()
    });
  }

  public logStockAlert(productId: string, currentQuantity: number, minimumQuantity: number) {
    this.logger.warn('Stock Alert - Low Inventory', {
      event: 'STOCK_ALERT',
      product_id: productId,
      current_quantity: currentQuantity,
      minimum_quantity: minimumQuantity,
      timestamp: new Date().toISOString()
    });
  }

  // Performance Logging
  public logDatabaseQuery(query: string, duration: number, service: string) {
    this.logger.debug('Database Query Performance', {
      event: 'DB_QUERY',
      query_type: query,
      duration_ms: duration,
      service: service,
      timestamp: new Date().toISOString()
    });
  }

  public logCacheHit(key: string, service: string) {
    this.logger.debug('Cache Hit', {
      event: 'CACHE_HIT',
      cache_key: key,
      service: service,
      timestamp: new Date().toISOString()
    });
  }

  public logCacheMiss(key: string, service: string) {
    this.logger.debug('Cache Miss', {
      event: 'CACHE_MISS',
      cache_key: key,
      service: service,
      timestamp: new Date().toISOString()
    });
  }

  // Error Logging
  public logError(error: Error, context: any = {}) {
    this.logger.error('Application Error', {
      event: 'ERROR',
      error_message: error.message,
      error_stack: error.stack,
      context: context,
      timestamp: new Date().toISOString()
    });
  }

  public logSecurityEvent(event: string, userId: string, details: any = {}) {
    this.logger.warn('Security Event', {
      event: 'SECURITY_EVENT',
      security_event_type: event,
      user_id: userId,
      details: details,
      timestamp: new Date().toISOString()
    });
  }

  // Generic logging methods
  public info(message: string, meta: any = {}) {
    this.logger.info(message, meta);
  }

  public error(message: string, meta: any = {}) {
    this.logger.error(message, meta);
  }

  public warn(message: string, meta: any = {}) {
    this.logger.warn(message, meta);
  }

  public debug(message: string, meta: any = {}) {
    this.logger.debug(message, meta);
  }
}

// Export singleton instance
export const manufacturingLogger = ManufacturingLogger.getInstance();
export { logger };
export default manufacturingLogger;