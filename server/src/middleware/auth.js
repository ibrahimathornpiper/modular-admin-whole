const jwt = require('jsonwebtoken');
const { getPublicKey } = require('../config/keys');
const { prisma } = require('../lib/prisma');

const JWT_SECRET = process.env.JWT_SECRET || 'fallback-secret-change-me';

function authenticateAdmin(req, res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Access token required' });
  }

  const token = authHeader.split(' ')[1];
  try {
    const payload = jwt.verify(token, JWT_SECRET);
    req.admin = payload;
    next();
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      return res.status(401).json({ error: 'Token expired' });
    }
    return res.status(403).json({ error: 'Invalid token' });
  }
}

async function verifyClientLicense(req, res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'License token required' });
  }

  const token = authHeader.split(' ')[1];
  const publicKey = getPublicKey();

  try {
    const payload = jwt.verify(token, publicKey, { algorithms: ['RS256'], issuer: 'license-server' });
    
    // Check database for active modules
    const clientModules = await prisma.clientModule.findMany({
      where: { clientId: payload.clientId, isActive: true },
      include: { module: true }
    });

    req.client = {
      ...payload,
      activeModules: clientModules.map(cm => cm.module.name)
    };

    next();
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      return res.status(401).json({ error: 'License token expired' });
    }
    return res.status(403).json({ error: 'Invalid license token' });
  }
}

module.exports = { authenticateAdmin, verifyClientLicense, JWT_SECRET };
