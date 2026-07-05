const express = require('express');
const auth = require('../middleware/auth');
const { run, get, all } = require('../database');

const router = express.Router();

// Add category
router.post('/', auth, async (req, res) => {
  try {
    const { name, color } = req.body;
    const user_id = req.user.id;

    if (!name) {
      return res.status(400).json({ message: 'Category name is required' });
    }

    const result = await run(
      'INSERT INTO categories (user_id, name, color) VALUES (?, ?, ?)',
      [user_id, name, color || '#3498db']
    );

    res.status(201).json({ 
      message: 'Category added successfully',
      category: { id: result.id, name, color: color || '#3498db' }
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Get all categories for user
router.get('/', auth, async (req, res) => {
  try {
    const user_id = req.user.id;
    const categories = await all(
      'SELECT * FROM categories WHERE user_id = ? ORDER BY name',
      [user_id]
    );
    res.json(categories);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Update category
router.put('/:id', auth, async (req, res) => {
  try {
    const { id } = req.params;
    const user_id = req.user.id;
    const { name, color } = req.body;

    const category = await get(
      'SELECT * FROM categories WHERE id = ? AND user_id = ?',
      [id, user_id]
    );

    if (!category) {
      return res.status(404).json({ message: 'Category not found' });
    }

    await run(
      'UPDATE categories SET name = ?, color = ? WHERE id = ?',
      [name, color, id]
    );

    res.json({ message: 'Category updated successfully' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Delete category
router.delete('/:id', auth, async (req, res) => {
  try {
    const { id } = req.params;
    const user_id = req.user.id;

    const category = await get(
      'SELECT * FROM categories WHERE id = ? AND user_id = ?',
      [id, user_id]
    );

    if (!category) {
      return res.status(404).json({ message: 'Category not found' });
    }

    await run('DELETE FROM categories WHERE id = ?', [id]);
    res.json({ message: 'Category deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;
