/**
 * @file Unit tests for StockService.
 * Repository is mocked - tests focus on error mapping logic.
 */

const StockService = require('../../src/services/stockService');
const { NotFoundError, BadRequestError } = require('../../src/errors/domainErrors');

describe('StockService', () => {
  let repo;
  let service;

  beforeEach(() => {
    repo = { atomicTrade: jest.fn() };
    service = new StockService(repo);
  });

  it('completes successfully on OK', async () => {
    repo.atomicTrade.mockResolvedValue('OK');
    await expect(service.trade('w1', 'AAPL', 'buy')).resolves.toBeUndefined();
  });

  it('throws NotFoundError on STOCK_NOT_FOUND', async () => {
    repo.atomicTrade.mockResolvedValue('STOCK_NOT_FOUND');
    await expect(service.trade('w1', 'X', 'buy')).rejects.toThrow(NotFoundError);
  });

  it('throws BadRequestError on BANK_EMPTY', async () => {
    repo.atomicTrade.mockResolvedValue('BANK_EMPTY');
    await expect(service.trade('w1', 'AAPL', 'buy')).rejects.toThrow(BadRequestError);
  });

  it('throws BadRequestError on WALLET_EMPTY', async () => {
    repo.atomicTrade.mockResolvedValue('WALLET_EMPTY');
    await expect(service.trade('w1', 'AAPL', 'sell')).rejects.toThrow(BadRequestError);
  });

  it('rejects invalid type without calling repo', async () => {
    await expect(service.trade('w1', 'AAPL', 'invalid')).rejects.toThrow(BadRequestError);
    expect(repo.atomicTrade).not.toHaveBeenCalled();
  });
});