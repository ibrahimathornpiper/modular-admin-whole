const express = require('express');
const crypto = require('crypto');
const { prisma } = require('../lib/prisma');
const { authenticateAdmin } = require('../middleware/auth');

const router = express.Router();
router.use(authenticateAdmin);

// GET /api/v1/clients
router.get('/', async (req, res, next) => {
  try {
    const clients = await prisma.client.findMany({
      include: { licenses: { orderBy: { createdAt: 'desc' }, take: 1 } },
      orderBy: { createdAt: 'desc' },
    });
    res.json(clients);
  } catch (error) {
    next(error);
  }
});

// GET /api/v1/clients/:id
router.get('/:id', async (req, res, next) => {
  try {
    const client = await prisma.client.findUnique({
      where: { id: req.params.id },
      include: { licenses: { orderBy: { createdAt: 'desc' } } },
    });
    if (!client) return res.status(404).json({ error: 'Client not found' });
    res.json(client);
  } catch (error) {
    next(error);
  }
});

// POST /api/v1/clients
router.post('/', async (req, res, next) => {
  try {
    const { name, domain } = req.body;
    if (!name || !domain) {
      return res.status(400).json({ error: 'Name and domain are required' });
    }
    const client = await prisma.client.create({
      data: { name, domain, secretKey: crypto.randomUUID() },
    });
    res.status(201).json(client);
  } catch (error) {
    next(error);
  }
});

// PUT /api/v1/clients/:id
router.put('/:id', async (req, res, next) => {
  try {
    const { name, domain, isActive } = req.body;
    const client = await prisma.client.update({
      where: { id: req.params.id },
      data: { name, domain, isActive },
    });
    res.json(client);
  } catch (error) {
    if (error.code === 'P2025') return res.status(404).json({ error: 'Client not found' });
    next(error);
  }
});

// DELETE /api/v1/clients/:id
router.delete('/:id', async (req, res, next) => {
  try {
    await prisma.client.delete({ where: { id: req.params.id } });
    res.status(204).send();
  } catch (error) {
    if (error.code === 'P2025') return res.status(404).json({ error: 'Client not found' });
    next(error);
  }
});

module.exports = router;
