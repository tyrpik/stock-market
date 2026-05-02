/**
 * @module routes/stocks
 * @description Bank-level stock endpoints.
 */

const express = require('express');
const { z } = require('zod');

const setBankSchema = z.object({
  stocks: z.array(z.object({
    name: z.string().min(1),
    quantity: z.number().int().min(0),
  })),
});

module.exports = (bankService) => {
  const router = express.Router();

  /** GET /stocks — bank state */
  router.get('/', async (req, res, next) => {
    try {
      res.json(await bankService.getBank());
    } catch (err) { next(err); }
  });

  /** POST /stocks — overwrite bank state */
  router.post('/', async (req, res, next) => {
    try {
      const parsed = setBankSchema.parse(req.body);
      await bankService.setBank(parsed.stocks);
      res.status(200).end();
    } catch (err) {
      if (err.name === 'ZodError') {
        return res.status(400).json({ error: 'Invalid body', details: err.errors });
      }
      next(err);
    }
  });

  return router;
};