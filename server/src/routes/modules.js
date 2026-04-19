const express = require('express');
const { prisma } = require('../lib/prisma');
const { authenticateAdmin } = require('../middleware/auth');

const router = express.Router();
router.use(authenticateAdmin);

// GET /api/v1/modules
router.get('/', async (req, res, next) => {
  try {
    const modules = await prisma.module.findMany({ orderBy: { name: 'asc' } });
    res.json(modules);
  } catch (error) {
    next(error);
  }
});

// POST /api/v1/modules
router.post('/', async (req, res, next) => {
  try {
    const { name, description, price } = req.body;
    if (!name) return res.status(400).json({ error: 'Name is required' });
    const mod = await prisma.module.create({
      data: { name, description: description || '', price: price || 0 },
    });
    res.status(201).json(mod);
  } catch (error) {
    if (error.code === 'P2002') return res.status(409).json({ error: 'Module already exists' });
    next(error);
  }
});

// PUT /api/v1/modules/:id
router.put('/:id', async (req, res, next) => {
  try {
    const { name, description, price } = req.body;
    const mod = await prisma.module.update({
      where: { id: req.params.id },
      data: { name, description, price },
    });
    res.json(mod);
  } catch (error) {
    if (error.code === 'P2025') return res.status(404).json({ error: 'Module not found' });
    next(error);
  }
});

// DELETE /api/v1/modules/:id
router.delete('/:id', async (req, res, next) => {
  try {
    await prisma.module.delete({ where: { id: req.params.id } });
    res.status(204).send();
  } catch (error) {
    if (error.code === 'P2025') return res.status(404).json({ error: 'Module not found' });
    next(error);
  }
});

module.exports = router;
