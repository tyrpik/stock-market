/**
 * @module repositories/redisRepository
 * @description Data access layer backed by Redis. All multi-step
 * operations are implemented as Lua scripts to guarantee atomicity
 * across multiple application instances.
 */

const BANK_KEY = 'bank:stocks';
const WALLET_KEY = (id) => `wallet:${id}`;
const LOG_KEY = 'audit:log';


/**
 * KEYS[1] = bank hash key
 * KEYS[2] = wallet hash key
 * KEYS[3] = audit log list key
 * ARGV[1] = stock name
 * ARGV[2] = operation type ('buy' | 'sell')
 * ARGV[3] = wallet id (for audit entry)
 *
 * Returns one of: 'OK', 'STOCK_NOT_FOUND', 'BANK_EMPTY', 'WALLET_EMPTY'
 */
const TRADE_SCRIPT = `
  local bank_qty = redis.call('HGET', KEYS[1], ARGV[1])
  if not bank_qty then
    return 'STOCK_NOT_FOUND'
  end
  bank_qty = tonumber(bank_qty)
  local wallet_qty = tonumber(redis.call('HGET', KEYS[2], ARGV[1]) or '0')

  if ARGV[2] == 'buy' then
    if bank_qty <= 0 then return 'BANK_EMPTY' end
    redis.call('HINCRBY', KEYS[1], ARGV[1], -1)
    redis.call('HINCRBY', KEYS[2], ARGV[1], 1)
  else
    if wallet_qty <= 0 then return 'WALLET_EMPTY' end
    redis.call('HINCRBY', KEYS[1], ARGV[1], 1)
    redis.call('HINCRBY', KEYS[2], ARGV[1], -1)
  end

  -- Build JSON manually to avoid cjson dependency
  local entry = '{"type":"' .. ARGV[2] ..
                '","wallet_id":"' .. ARGV[3] ..
                '","stock_name":"' .. ARGV[1] .. '"}'
  redis.call('RPUSH', KEYS[3], entry)
  return 'OK'
`;

class RedisRepository {
  /**
   * @param {import('ioredis').Redis} redis - ioredis client instance
   */
  constructor(redis) {
    this.redis = redis;
  }

  /**
   * Atomically performs a buy or sell and appends an audit log entry.
   * @param {string} walletId
   * @param {string} stockName
   * @param {'buy'|'sell'} type
   * @returns {Promise<'OK'|'STOCK_NOT_FOUND'|'BANK_EMPTY'|'WALLET_EMPTY'>}
   */
  async atomicTrade(walletId, stockName, type) {
    return this.redis.eval(
      TRADE_SCRIPT,
      3,
      BANK_KEY, WALLET_KEY(walletId), LOG_KEY,
      stockName, type, walletId,
    );
  }

  /**
   * Replaces the bank state with the provided stock list.
   * @param {Array<{name: string, quantity: number}>} stocks
   */
  async setBank(stocks) {
    const pipeline = this.redis.multi();
    pipeline.del(BANK_KEY);
    if (stocks.length > 0) {
      const flat = stocks.flatMap(s => [s.name, String(s.quantity)]);
      pipeline.hset(BANK_KEY, ...flat);
    }
    await pipeline.exec();
  }

  /**
   * @returns {Promise<Array<{name: string, quantity: number}>>}
   */
  async getBank() {
    const data = await this.redis.hgetall(BANK_KEY);
    return Object.entries(data).map(([name, q]) => ({
      name, quantity: parseInt(q, 10),
    }));
  }

  /**
   * @param {string} walletId
   * @returns {Promise<Array<{name: string, quantity: number}>>}
   */
  async getWallet(walletId) {
    const data = await this.redis.hgetall(WALLET_KEY(walletId));
    return Object.entries(data)
      .map(([name, q]) => ({ name, quantity: parseInt(q, 10) }))
      .filter(s => s.quantity > 0);
  }

  /**
   * @returns {Promise<number>} quantity (0 if absent)
   */
  async getWalletStock(walletId, stockName) {
    const value = await this.redis.hget(WALLET_KEY(walletId), stockName);
    return value ? parseInt(value, 10) : 0;
  }

  /**
   * @returns {Promise<Array<object>>} audit log in chronological order
   */
  async getLog() {
    const entries = await this.redis.lrange(LOG_KEY, 0, -1);
    return entries.map(e => JSON.parse(e));
  }
}

module.exports = RedisRepository;