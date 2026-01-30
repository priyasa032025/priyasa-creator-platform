const jwt = require('jsonwebtoken');

// Creator authentication middleware
const creatorAuth = (req, res, next) => {
  try {
    const token = req.headers.authorization?.split(' ')[1];

    if (!token) {
      return res.status(401).json({ message: 'No token provided' });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // Ensure token is for creator role
    if (decoded.role !== 'creator') {
      return res.status(403).json({ message: 'Forbidden: Creator access required' });
    }

    req.creator = decoded;
    next();
  } catch (error) {
    return res.status(401).json({ message: 'Invalid token', error: error.message });
  }
};

module.exports = creatorAuth;
