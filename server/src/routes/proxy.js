const express = require('express');
const jwt = require('jsonwebtoken');
const { verifyClientLicense } = require('../middleware/auth');

const router = express.Router();

// POST /api/proxy/module-core/data
// Verifies client license token (RS256) and returns mock data if the module is allowed
router.post('/module-core/data', verifyClientLicense, (req, res) => {
  try {
    // Check if module-core is in active modules
    if (!req.client.activeModules || !req.client.activeModules.includes('module-core')) {
      return res.status(403).json({ error: 'Module "module-core" is not licensed for this client' });
    }

    // Return mock business data
    res.json({
      success: true,
      client: req.client.clientName,
      module: 'module-core',
      data: {
        users: 1254,
        revenue: 48720.5,
        activeSubscriptions: 312,
        churnRate: 2.4,
        topProducts: ['Premium Plan', 'Starter Pack', 'Enterprise Suite'],
      },
      generatedAt: new Date().toISOString(),
    });
  } catch (error) {
    res.status(500).json({ error: 'Internal server error' });
  }
});

module.exports = router;
