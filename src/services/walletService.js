/**
 * @module services/walletService
 * @description Read-only operations for wallets.
 */

class WalletService {
  constructor(repository) {
    this.repo = repository;
  }

  /**
   * Returns the full wallet state. Wallets are created on demand by
   * trade operations, so an unknown wallet simply has empty stocks.
   */
  async getWallet(walletId) {
    const stocks = await this.repo.getWallet(walletId);
    return { id: walletId, stocks };
  }

  /**
   * Returns the quantity of a single stock in a wallet.
   */
  async getStockQuantity(walletId, stockName) {
    return this.repo.getWalletStock(walletId, stockName);
  }
}

module.exports = WalletService;