const express = require('express');
const auth = require('../middleware/auth');
const { run, get, all } = require('../database');

const router = express.Router();

// Set budget
router.post('/', auth, async (req, res) => {
  try {
    const { category_id, limit_amount, month, year } = req.body;
    const user_id = req.user.id;

    if (!category_id || !limit_amount || !month || !year) {
      return res.status(400).json({ message: 'All fields are required' });
    }

    const result = await run(
      'INSERT INTO budgets (user_id, category_id, limit_amount, month, year) VALUES (?, ?, ?, ?, ?) ON CONFLICT(user_id, category_id, month, year) DO UPDATE SET limit_amount = ?',
      [user_id, category_id, limit_amount, month, year, limit_amount]
    );

    res.status(201).json({ 
      message: 'Budget set successfully',
      budget: { user_id, category_id, limit_amount, month, year }
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Get budgets for user
router.get('/', auth, async (req, res) => {
  try {
    const user_id = req.user.id;
    const { month, year } = req.query;

    let query = 'SELECT b.*, c.name as category_name FROM budgets b JOIN categories c ON b.category_id = c.id WHERE b.user_id = ?';
    const params = [user_id];

    if (month) {
      query += ' AND b.month = ?';
      params.push(month);
    }

    if (year) {
      query += ' AND b.year = ?';
      params.push(year);
    }

    const budgets = await all(query, params);
    res.json(budgets);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Get budget progress
router.get('/progress/:month/:year', auth, async (req, res) => {
  try {
    const user_id = req.user.id;
    const { month, year } = req.params;

    const budgets = await all(
      'SELECT b.*, c.name as category_name FROM budgets b JOIN categories c ON b.category_id = c.id WHERE b.user_id = ? AND b.month = ? AND b.year = ?',
      [user_id, month, year]
    );

    const progress = await Promise.all(budgets.map(async (budget) => {
      const spent = await get(
        'SELECT SUM(amount) as total FROM expenses WHERE user_id = ? AND category_id = ? AND strftime("%m", date) = ? AND strftime("%Y", date) = ?',
        [user_id, budget.category_id, String(month).padStart(2, '0'), year]
      );

      return {
        ...budget,
        spent: spent.total || 0,
        remaining: budget.limit_amount - (spent.total || 0),
        percentage: ((spent.total || 0) / budget.limit_amount) * 100
      };
    }));

    res.json(progress);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Delete budget
router.delete('/:id', auth, async (req, res) => {
  try {
    const { id } = req.params;
    const user_id = req.user.id;

    const budget = await get(
      'SELECT * FROM budgets WHERE id = ? AND user_id = ?',
      [id, user_id]
    );

    if (!budget) {
      return res.status(404).json({ message: 'Budget not found' });
    }

    await run('DELETE FROM budgets WHERE id = ?', [id]);
    res.json({ message: 'Budget deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;
