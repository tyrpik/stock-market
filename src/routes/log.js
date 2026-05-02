/**
 * @module routes/log
 * @description Audit log endpoint.
 */

const express = require('express');

module.exports = (auditService) => {
  const router = express.Router();

  router.get('/', async (req, res, next) => {
    try {
      res.json(await auditService.getLog());
    } catch (err) { next(err); }
  });

  return router;
};