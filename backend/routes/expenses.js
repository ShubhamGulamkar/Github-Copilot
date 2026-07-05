const express = require('express');
const auth = require('../middleware/auth');
const { run, get, all } = require('../database');

const router = express.Router();

// Add expense
router.post('/', auth, async (req, res) => {
  try {
    const { category_id, amount, description, date, is_recurring, recurring_frequency } = req.body;
    const user_id = req.user.id;

    if (!category_id || !amount || !date) {
      return res.status(400).json({ message: 'Category, amount, and date are required' });
    }

    const result = await run(
      'INSERT INTO expenses (user_id, category_id, amount, description, date, is_recurring, recurring_frequency) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [user_id, category_id, amount, description || '', date, is_recurring || 0, recurring_frequency || null]
    );

    res.status(201).json({ 
      message: 'Expense added successfully',
      expense: { id: result.id, user_id, category_id, amount, description, date }
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Get all expenses for user
router.get('/', auth, async (req, res) => {
  try {
    const user_id = req.user.id;
    const { startDate, endDate, category_id } = req.query;

    let query = 'SELECT e.*, c.name as category_name FROM expenses e JOIN categories c ON e.category_id = c.id WHERE e.user_id = ?';
    const params = [user_id];

    if (startDate) {
      query += ' AND e.date >= ?';
      params.push(startDate);
    }

    if (endDate) {
      query += ' AND e.date <= ?';
      params.push(endDate);
    }

    if (category_id) {
      query += ' AND e.category_id = ?';
      params.push(category_id);
    }

    query += ' ORDER BY e.date DESC';

    const expenses = await all(query, params);
    res.json(expenses);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Get single expense
router.get('/:id', auth, async (req, res) => {
  try {
    const { id } = req.params;
    const user_id = req.user.id;

    const expense = await get(
      'SELECT * FROM expenses WHERE id = ? AND user_id = ?',
      [id, user_id]
    );

    if (!expense) {
      return res.status(404).json({ message: 'Expense not found' });
    }

    res.json(expense);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Update expense
router.put('/:id', auth, async (req, res) => {
  try {
    const { id } = req.params;
    const user_id = req.user.id;
    const { category_id, amount, description, date } = req.body;

    const expense = await get(
      'SELECT * FROM expenses WHERE id = ? AND user_id = ?',
      [id, user_id]
    );

    if (!expense) {
      return res.status(404).json({ message: 'Expense not found' });
    }

    await run(
      'UPDATE expenses SET category_id = ?, amount = ?, description = ?, date = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
      [category_id, amount, description, date, id]
    );

    res.json({ message: 'Expense updated successfully' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Delete expense
router.delete('/:id', auth, async (req, res) => {
  try {
    const { id } = req.params;
    const user_id = req.user.id;

    const expense = await get(
      'SELECT * FROM expenses WHERE id = ? AND user_id = ?',
      [id, user_id]
    );

    if (!expense) {
      return res.status(404).json({ message: 'Expense not found' });
    }

    await run('DELETE FROM expenses WHERE id = ?', [id]);
    res.json({ message: 'Expense deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;
