/**
 * @module routes/wallets
 * @description Express routes for wallet operations.
 */

const express = require('express');

/**
 * Builds the wallets router.
 * @param {StockService} stockService
 * @param {WalletService} walletService
 * @returns {express.Router}
 */
module.exports = (stockService, walletService) => {
  const router = express.Router();

  /**
   * POST /wallets/:walletId/stocks/:stockName
   * Buys or sells a single stock for the wallet.
   */
  router.post('/:walletId/stocks/:stockName', async (req, res, next) => {
    try {
      const { walletId, stockName } = req.params;
      const { type } = req.body || {};
      await stockService.trade(walletId, stockName, type);
      res.status(200).end();
    } catch (err) { next(err); }
  });

  /** GET /wallets/:walletId — full wallet state */
  router.get('/:walletId', async (req, res, next) => {
    try {
      const wallet = await walletService.getWallet(req.params.walletId);
      res.json(wallet);
    } catch (err) { next(err); }
  });

  /** GET /wallets/:walletId/stocks/:stockName — single quantity */
  router.get('/:walletId/stocks/:stockName', async (req, res, next) => {
    try {
      const qty = await walletService.getStockQuantity(
        req.params.walletId,
        req.params.stockName
      );
      res.type('text/plain').send(String(qty));
    } catch (err) { next(err); }
  });

  return router;
};