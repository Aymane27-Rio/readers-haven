import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import { createProxyMiddleware } from 'http-proxy-middleware';
import { createLogger, initializeTracing, createHttpMetrics } from '../shared/libs/observability.js';

const SERVICE_NAME = 'gateway';
const PORT = parseInt(process.env.PORT || '3000', 10);
const BACKEND_URL = process.env.BACKEND_URL || 'http://auth-service:5001';

const logger = createLogger(SERVICE_NAME);
initializeTracing(SERVICE_NAME, logger);
const { metricsMiddleware, metricsHandler } = createHttpMetrics(SERVICE_NAME);

const app = express();
app.disable('x-powered-by');

// CORS configuration: allow frontend origins and pass credentials
const allowedOrigins = (process.env.ALLOWED_ORIGINS || 'http://localhost:32173,http://localhost:5173').split(',').map(o => o.trim());
app.use(cors({
  origin: allowedOrigins,
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS', 'PATCH'],
  allowedHeaders: ['Content-Type', 'X-CSRF-Token', 'X-XSRF-Token', 'Authorization'],
}));
app.use(helmet());
morgan.token('request-path', (req) => req.path);
app.use(morgan(':method :request-path :status :response-time ms'));
app.use(metricsMiddleware);

const createProxy = (target) => createProxyMiddleware({
  target,
  changeOrigin: true,
  logProvider: () => ({
    log: (...args) => logger.info({ msg: 'proxy', args }),
    debug: (...args) => logger.debug({ msg: 'proxy', args }),
    info: (...args) => logger.info({ msg: 'proxy', args }),
    warn: (...args) => logger.warn({ msg: 'proxy', args }),
    error: (...args) => logger.error({ msg: 'proxy', args }),
  }),
});

app.get('/health', (_req, res) => {
  res.json({ status: 'ok', service: SERVICE_NAME });
});

app.get('/metrics', metricsHandler);

// Route to specific services. These environment variables are provided by the
// Kubernetes ConfigMap and can be overridden for local development.
app.use('/api/books', createProxy(process.env.BOOKS_SERVICE_URL || 'http://books-service:5002'));
app.use('/api/inventory', createProxy(process.env.INVENTORY_SERVICE_URL || 'http://inventory-service:5005'));
app.use('/api/orders', createProxy(process.env.ORDER_SERVICE_URL || 'http://order-service:5004'));
app.use('/api/payments', createProxy(process.env.PAYMENT_SERVICE_URL || 'http://payment-service:5010'));
app.use('/api/quotes', createProxy(process.env.QUOTES_SERVICE_URL || 'http://quotes-service:5003'));
app.use('/auth', createProxy(BACKEND_URL));
app.use('/api', createProxy(BACKEND_URL));

app.get('/', (_req, res) => {
  res.json({ status: 'ok', service: SERVICE_NAME });
});

app.use((err, _req, res, _next) => {
  logger.error({ msg: 'Unhandled error', error: err.message });
  res.status(500).json({ status: 'error', message: 'Internal server error' });
});

if (process.env.NODE_ENV !== 'test') {
  app.listen(PORT, () => {
    logger.info({ msg: 'Gateway listening', port: PORT, target: BACKEND_URL });
  });
}

export { app };
