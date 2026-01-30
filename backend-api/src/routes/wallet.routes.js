const express = require('express');
const router = express.Router();
const WalletService = require('../services/walletService');
const { authenticateCreator } = require('../middlewares/authMiddleware');
const creatorApproved = require('../middlewares/creatorApproved');

/**
 * @route GET /api/wallet/balance
 * @desc Get current wallet balance for creator
 * @access Private (Creator - Approved)
 */
router.get('/balance', authenticateCreator, creatorApproved, async (req, res) => {
  try {
    const creatorId = req.creator.id;
    const result = await WalletService.getBalance(creatorId);

    if (result.success) {
      res.json(result);
    } else {
      res.status(400).json(result);
    }
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
});

/**
 * @route GET /api/wallet/transactions
 * @desc Get wallet transaction history
 * @access Private (Creator - Approved)
 */
router.get('/transactions', authenticateCreator, creatorApproved, async (req, res) => {
  try {
    const creatorId = req.creator.id;
    const limit = parseInt(req.query.limit) || 50;
    const offset = parseInt(req.query.offset) || 0;

    const result = await WalletService.getTransactionHistory(creatorId, limit, offset);

    if (result.success) {
      res.json(result);
    } else {
      res.status(400).json(result);
    }
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
});

module.exports = router;
