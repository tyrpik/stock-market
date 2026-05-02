/**
 * @module services/auditService
 * @description Provides access to the audit log.
 */

class AuditService {
  constructor(repository) {
    this.repo = repository;
  }

  async getLog() {
    const log = await this.repo.getLog();
    return { log };
  }
}

module.exports = AuditService;