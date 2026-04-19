const express = require('express');
const jwt = require('jsonwebtoken');
const { prisma } = require('../lib/prisma');
const { authenticateAdmin, verifyClientLicense } = require('../middleware/auth');
const { getPrivateKey } = require('../config/keys');

const router = express.Router();

// POST /api/v1/generate-license
router.post('/generate-license', authenticateAdmin, async (req, res, next) => {
  try {
    const { clientId, activeModules, expiresInDays = 365 } = req.body;

    if (!clientId || !activeModules || !Array.isArray(activeModules)) {
      return res.status(400).json({ error: 'clientId and activeModules (array) are required' });
    }

    const client = await prisma.client.findUnique({ where: { id: clientId } });
    if (!client) return res.status(404).json({ error: 'Client not found' });

    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + expiresInDays);

    const privateKey = getPrivateKey();
    const licenseToken = jwt.sign(
      {
        clientId: client.id,
        clientName: client.name,
        domain: client.domain,
        secretKey: client.secretKey,
      },
      privateKey,
      { algorithm: 'RS256', expiresIn: `${expiresInDays}d`, issuer: 'license-server', subject: client.id }
    );

    // Sync active modules to ClientModule table
    // 1. Fetch all modules
    const allModules = await prisma.module.findMany();
    const activeModuleIds = allModules.filter(m => activeModules.includes(m.name)).map(m => m.id);

    // 2. Clear existing assignments for this client
    await prisma.clientModule.deleteMany({ where: { clientId: client.id } });

    // 3. Insert new assignments
    if (activeModuleIds.length > 0) {
      await prisma.clientModule.createMany({
        data: activeModuleIds.map(moduleId => ({
          clientId: client.id,
          moduleId,
          isActive: true
        }))
      });
    }

    const license = await prisma.license.create({
      data: {
        clientId: client.id,
        activeModules: '[]', // Obsolete but required by schema until dropped
        token: licenseToken,
        expiresAt,
      },
    });

    res.json({
      license: { id: license.id, clientId: license.clientId, activeModules, expiresAt: license.expiresAt },
      token: licenseToken,
    });
  } catch (error) {
    next(error);
  }
});

// POST /api/v1/client-sync/modules
router.post('/client-sync/modules', verifyClientLicense, (req, res) => {
  res.json(req.client.activeModules || []);
});

module.exports = router;
