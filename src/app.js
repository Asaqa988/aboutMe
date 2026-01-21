import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import { connectDatabase } from './config/database.js';
import { apiLimiter } from './middleware/rateLimiter.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';
import uploadRoutes from './routes/upload.js';
import queryRoutes from './routes/query.js';
import statsRoutes from './routes/stats.js';

// Initialize Express app
const app = express();
const PORT = process.env.PORT || 3000;

// Security middleware
app.use(helmet());
app.use(cors());

// Body parsing middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Logging middleware
if (process.env.NODE_ENV !== 'test') {
  app.use(morgan('combined'));
}

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({
    success: true,
    message: 'HR AI Assistant API is running',
    timestamp: new Date().toISOString()
  });
});

// API routes
app.use('/api/upload', apiLimiter, uploadRoutes);
app.use('/api/query', apiLimiter, queryRoutes);
app.use('/api/stats', apiLimiter, statsRoutes);

// 404 handler
app.use(notFoundHandler);

// Global error handler
app.use(errorHandler);

// Start server
async function startServer() {
  try {
    // Connect to database
    await connectDatabase();
    
    // Start listening
    app.listen(PORT, () => {
      console.log(`\n🚀 HR AI Assistant API Server`);
      console.log(`📍 Running on http://localhost:${PORT}`);
      console.log(`🌍 Environment: ${process.env.NODE_ENV || 'development'}`);
      console.log(`\nAvailable endpoints:`);
      console.log(`  GET  /health                - Health check`);
      console.log(`  POST /api/upload            - Upload CV PDF`);
      console.log(`  GET  /api/upload/:id        - Get upload status`);
      console.log(`  POST /api/query             - Natural language query`);
      console.log(`  GET  /api/query/schema      - Get query schema`);
      console.log(`  GET  /api/stats             - System statistics`);
      console.log(`\n✅ Server ready to accept requests\n`);
    });
  } catch (error) {
    console.error('Failed to start server:', error);
    process.exit(1);
  }
}

// Start the server
startServer();

export default app;
