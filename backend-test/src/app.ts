import express from 'express';
import cors from 'cors';
import { router } from './routes';
import { globalErrorHandler } from './middleware/error.middleware';
import { apiLimiter } from './middleware/rateLimiter.middleware';

const app = express();

app.use(cors());
app.use(express.json());
app.use('/api', apiLimiter);

app.get('/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

app.use('/api', router);

app.use((_req, res) => {
  res.status(404).json({ error: 'Route not found' });
});

app.use(globalErrorHandler);

export default app;
