const jwt = require('jsonwebtoken');
const Creator = require('../models/Creator');

/**
 * Middleware to check if creator is approved
 * Must be used AFTER creatorAuth middleware
 */
const creatorApproved = async (req, res, next) => {
  try {
    if (!req.creator) {
      return res.status(401).json({ message: 'Authentication required' });
    }

    const creator = await Creator.findByPk(req.creator.id);

    if (!creator) {
      return res.status(404).json({ message: 'Creator not found' });
    }

    // Check if approved
    if (creator.status !== 'approved') {
      return res.status(403).json({
        message: '🚫 Dashboard access restricted',
        status: creator.status,
        details: {
          pending: '⏳ Your application is under review. Please wait for admin approval.',
          rejected: '❌ Your application was rejected. Please contact support.',
          blocked: '🔒 Your account has been blocked. Please contact support.',
        }[creator.status],
      });
    }

    // Attach full creator data to request
    req.creator.fullData = creator;
    next();
  } catch (error) {
    return res.status(500).json({ message: 'Middleware error', error: error.message });
  }
};

module.exports = creatorApproved;
