/**
 * @module app
 * @description Express application factory. Builds the app with all
 * dependencies injected so it can be unit-tested with mocks.
 */

const express = require('express');
const pinoHttp = require('pino-http');

const RedisRepository = require('./repositories/redisRepository');
const StockService = require('./services/stockService');
const WalletService = require('./services/walletService');
const BankService = require('./services/bankService');
const AuditService = require('./services/auditService');

const walletsRouter = require('./routes/wallets');
const stocksRouter = require('./routes/stocks');
const logRouter = require('./routes/log');
const chaosRouter = require('./routes/chaos');
const errorHandler = require('./middleware/errorHandler');

/**
 * Builds an Express app.
 * @param {import('ioredis').Redis} redis
 * @returns {express.Express}
 */
function buildApp(redis) {
  const app = express();
  app.use(express.json());
  if (process.env.NODE_ENV !== 'test') {
    app.use(pinoHttp());
  }

  const repo = new RedisRepository(redis);
  const stockService = new StockService(repo);
  const walletService = new WalletService(repo);
  const bankService = new BankService(repo);
  const auditService = new AuditService(repo);

  // Health check for the load balancer
  app.get('/health', async (req, res) => {
    try {
      await redis.ping();
      res.status(200).json({ status: 'ok' });
    } catch {
      res.status(503).json({ status: 'unhealthy' });
    }
  });

  app.use('/wallets', walletsRouter(stockService, walletService));
  app.use('/stocks', stocksRouter(bankService));
  app.use('/log', logRouter(auditService));
  app.use('/chaos', chaosRouter());

  app.use(errorHandler);
  return app;
}

module.exports = buildApp;