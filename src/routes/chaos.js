/**
 * @module routes/chaos
 * @description Endpoint that terminates the current instance.
 * The load balancer will route subsequent traffic to remaining healthy instances.
 */
const express = require('express');

module.exports = () => {
  const router = express.Router();

  /**
   * POST /chaos — kills this instance.
   * Responds first, then exits so the client receives confirmation.
   */
  router.post('/', (req, res) => {
    res.status(200).end();
    // Allow response to flush before exit
    setImmediate(() => process.exit(1));
  });

  return router;
};