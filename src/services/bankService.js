/**
 * @module services/bankService
 * @description Manages the bank's stock inventory.
 */

class BankService {
  constructor(repository) {
    this.repo = repository;
  }

  async getBank() {
    const stocks = await this.repo.getBank();
    return { stocks };
  }

  async setBank(stocks) {
    await this.repo.setBank(stocks);
  }
}

module.exports = BankService;