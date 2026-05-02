/**
 * @file Integration tests for the REST API.
 * Uses supertest to call the Express app directly with an
 * in-memory Redis mock so tests are fast and isolated.
 */

const request = require('supertest');
const Redis = require('ioredis-mock');
const buildApp = require('../../src/app');

describe('Stock Market API', () => {
  let app;
  let redis;

  beforeEach(() => {
    redis = new Redis();
    app = buildApp(redis);
  });

  afterEach(async () => {
    await redis.flushall();
    redis.disconnect();
  });

  describe('GET /health', () => {
    it('returns 200 when Redis is reachable', async () => {
      const res = await request(app).get('/health');
      expect(res.status).toBe(200);
      expect(res.body.status).toBe('ok');
    });
  });

  describe('POST /stocks', () => {
    it('sets bank state and returns 200', async () => {
      const res = await request(app)
        .post('/stocks')
        .send({ stocks: [{ name: 'AAPL', quantity: 5 }] });
      expect(res.status).toBe(200);

      const get = await request(app).get('/stocks');
      expect(get.body.stocks).toEqual([{ name: 'AAPL', quantity: 5 }]);
    });

    it('rejects invalid body with 400', async () => {
      const res = await request(app).post('/stocks').send({ wrong: 'shape' });
      expect(res.status).toBe(400);
    });
  });

  describe('POST /wallets/:walletId/stocks/:stockName', () => {
    beforeEach(async () => {
      await request(app)
        .post('/stocks')
        .send({ stocks: [{ name: 'AAPL', quantity: 2 }] });
    });

    it('buys a stock successfully', async () => {
      const res = await request(app)
        .post('/wallets/w1/stocks/AAPL')
        .send({ type: 'buy' });
      expect(res.status).toBe(200);

      const wallet = await request(app).get('/wallets/w1');
      expect(wallet.body).toEqual({
        id: 'w1',
        stocks: [{ name: 'AAPL', quantity: 1 }],
      });

      const bank = await request(app).get('/stocks');
      expect(bank.body.stocks).toEqual([{ name: 'AAPL', quantity: 1 }]);
    });

    it('returns 404 for unknown stock', async () => {
      const res = await request(app)
        .post('/wallets/w1/stocks/UNKNOWN')
        .send({ type: 'buy' });
      expect(res.status).toBe(404);
    });

    it('returns 400 when bank is empty', async () => {
      await request(app).post('/wallets/w1/stocks/AAPL').send({ type: 'buy' });
      await request(app).post('/wallets/w1/stocks/AAPL').send({ type: 'buy' });

      const res = await request(app)
        .post('/wallets/w2/stocks/AAPL')
        .send({ type: 'buy' });
      expect(res.status).toBe(400);
    });

    it('returns 400 when wallet has no stock to sell', async () => {
      const res = await request(app)
        .post('/wallets/empty/stocks/AAPL')
        .send({ type: 'sell' });
      expect(res.status).toBe(400);
    });

    it('sells a previously bought stock', async () => {
      await request(app).post('/wallets/w1/stocks/AAPL').send({ type: 'buy' });
      const res = await request(app)
        .post('/wallets/w1/stocks/AAPL')
        .send({ type: 'sell' });
      expect(res.status).toBe(200);

      const wallet = await request(app).get('/wallets/w1');
      expect(wallet.body.stocks).toEqual([]);
    });
  });

  describe('GET /wallets/:walletId', () => {
    it('returns empty stocks for unknown wallet', async () => {
      const res = await request(app).get('/wallets/never-seen');
      expect(res.status).toBe(200);
      expect(res.body).toEqual({ id: 'never-seen', stocks: [] });
    });
  });

  describe('GET /wallets/:walletId/stocks/:stockName', () => {
    it('returns 0 for unknown stock in wallet', async () => {
      const res = await request(app).get('/wallets/w1/stocks/AAPL');
      expect(res.status).toBe(200);
      expect(res.text).toBe('0');
    });
  });

  describe('GET /log', () => {
    it('logs only successful operations', async () => {
      await request(app).post('/stocks').send({ stocks: [{ name: 'AAPL', quantity: 1 }] });

      // success
      await request(app).post('/wallets/w1/stocks/AAPL').send({ type: 'buy' });
      // failure - bank empty
      await request(app).post('/wallets/w2/stocks/AAPL').send({ type: 'buy' });
      // failure - unknown stock
      await request(app).post('/wallets/w1/stocks/NONE').send({ type: 'buy' });

      const res = await request(app).get('/log');
      expect(res.body.log).toHaveLength(1);
      expect(res.body.log[0]).toEqual({
        type: 'buy',
        wallet_id: 'w1',
        stock_name: 'AAPL',
      });
    });
  });
});