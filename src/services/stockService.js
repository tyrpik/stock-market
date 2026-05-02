/**
 * @module stockService
 * @description Core business logic for the stock market simulator.
 * Coordinates atomic buy/sell operations between wallets and the bank,
 * and ensures audit log entries are written for successful user operations.
 */

const { NotFoundError, BadRequestError } = require('../errors/domainErrors');

class StockService {
  /**
   * @param {RedisRepository} repository - data access layer
   */
  constructor(repository) {
    this.repo = repository;
  }

  /**
   * Executes a buy or sell of a single stock for a given wallet.
   * The operation is atomic: bank inventory and wallet inventory
   * are updated together, and the audit log is appended on success.
   *
   * @param {string} walletId - wallet identifier (created on demand)
   * @param {string} stockName - name of the stock to trade
   * @param {'buy'|'sell'} type - operation type
   * @throws {NotFoundError} if the stock does not exist in the bank registry
   * @throws {BadRequestError} if the bank/wallet has insufficient inventory
   * @returns {Promise<void>}
   */
  async trade(walletId, stockName, type) {
    if (type !== 'buy' && type !== 'sell') {
      throw new BadRequestError(`Invalid operation type: ${type}`);
    }

    const result = await this.repo.atomicTrade(walletId, stockName, type);

    switch (result) {
      case 'OK':
        return;
      case 'STOCK_NOT_FOUND':
        throw new NotFoundError(`Stock '${stockName}' does not exist`);
      case 'BANK_EMPTY':
        throw new BadRequestError(`Bank has no '${stockName}' available`);
      case 'WALLET_EMPTY':
        throw new BadRequestError(`Wallet has no '${stockName}' to sell`);
      default:
        throw new Error(`Unexpected repository result: ${result}`);
    }
  }
}

module.exports = StockService;