const jwt = require('jsonwebtoken');

const JWT_SECRET = process.env.JWT_SECRET || 'aerocampus_secret_key_2026';

// Verifies the user is logged in via Bearer Token
const verifyToken = (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Authentication required. No token provided.' });
  }

  const token = authHeader.split(' ')[1];
  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    req.user = decoded; // { id, role, department, name }
    next();
  } catch (err) {
    return res.status(403).json({ error: 'Session expired or invalid token. Please log in again.' });
  }
};

module.exports = { verifyToken, JWT_SECRET };