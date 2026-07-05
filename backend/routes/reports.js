const express = require('express');
const auth = require('../middleware/auth');
const { all, get } = require('../database');
const PDFDocument = require('pdfkit');
const { createObjectCsvWriter } = require('csv-writer');
const path = require('path');
const fs = require('fs');

const router = express.Router();

// Get monthly summary
router.get('/summary/:month/:year', auth, async (req, res) => {
  try {
    const user_id = req.user.id;
    const { month, year } = req.params;
    const monthStr = String(month).padStart(2, '0');

    const summary = await all(
      `SELECT c.name, SUM(e.amount) as total, COUNT(e.id) as count
       FROM expenses e
       JOIN categories c ON e.category_id = c.id
       WHERE e.user_id = ? AND strftime("%m", e.date) = ? AND strftime("%Y", e.date) = ?
       GROUP BY e.category_id`,
      [user_id, monthStr, year]
    );

    const totalExpense = await get(
      `SELECT SUM(amount) as total FROM expenses 
       WHERE user_id = ? AND strftime("%m", date) = ? AND strftime("%Y", date) = ?`,
      [user_id, monthStr, year]
    );

    res.json({
      month,
      year,
      byCategory: summary,
      total: totalExpense.total || 0
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Get yearly summary
router.get('/yearly/:year', auth, async (req, res) => {
  try {
    const user_id = req.user.id;
    const { year } = req.params;

    const summary = await all(
      `SELECT strftime("%m", e.date) as month, SUM(e.amount) as total
       FROM expenses e
       WHERE e.user_id = ? AND strftime("%Y", e.date) = ?
       GROUP BY month
       ORDER BY month`,
      [user_id, year]
    );

    res.json({ year, byMonth: summary });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Export to CSV
router.get('/export/csv/:month/:year', auth, async (req, res) => {
  try {
    const user_id = req.user.id;
    const { month, year } = req.params;
    const monthStr = String(month).padStart(2, '0');

    const expenses = await all(
      `SELECT e.*, c.name as category FROM expenses e
       JOIN categories c ON e.category_id = c.id
       WHERE e.user_id = ? AND strftime("%m", e.date) = ? AND strftime("%Y", e.date) = ?
       ORDER BY e.date`,
      [user_id, monthStr, year]
    );

    const fileName = `expenses_${year}_${monthStr}.csv`;
    const filePath = path.join(__dirname, '../exports', fileName);

    // Create exports directory if it doesn't exist
    if (!fs.existsSync(path.dirname(filePath))) {
      fs.mkdirSync(path.dirname(filePath), { recursive: true });
    }

    const csvWriter = createObjectCsvWriter({
      path: filePath,
      header: [
        { id: 'date', title: 'Date' },
        { id: 'category', title: 'Category' },
        { id: 'description', title: 'Description' },
        { id: 'amount', title: 'Amount' }
      ]
    });

    await csvWriter.writeRecords(expenses);
    res.download(filePath);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Export to PDF
router.get('/export/pdf/:month/:year', auth, async (req, res) => {
  try {
    const user_id = req.user.id;
    const { month, year } = req.params;
    const monthStr = String(month).padStart(2, '0');

    const expenses = await all(
      `SELECT e.*, c.name as category FROM expenses e
       JOIN categories c ON e.category_id = c.id
       WHERE e.user_id = ? AND strftime("%m", e.date) = ? AND strftime("%Y", e.date) = ?
       ORDER BY e.date`,
      [user_id, monthStr, year]
    );

    const totalExpense = await get(
      `SELECT SUM(amount) as total FROM expenses 
       WHERE user_id = ? AND strftime("%m", date) = ? AND strftime("%Y", date) = ?`,
      [user_id, monthStr, year]
    );

    const doc = new PDFDocument();
    const fileName = `expenses_${year}_${monthStr}.pdf`;
    const filePath = path.join(__dirname, '../exports', fileName);

    if (!fs.existsSync(path.dirname(filePath))) {
      fs.mkdirSync(path.dirname(filePath), { recursive: true });
    }

    const stream = fs.createWriteStream(filePath);
    doc.pipe(stream);

    // Title
    doc.fontSize(20).text('Expense Report', 100, 50);
    doc.fontSize(12).text(`${year}-${monthStr}`, 100, 75);

    // Summary
    doc.fontSize(14).text('Summary', 100, 110);
    doc.fontSize(11).text(`Total Expenses: $${(totalExpense.total || 0).toFixed(2)}`, 100, 130);
    doc.fontSize(11).text(`Number of Expenses: ${expenses.length}`, 100, 150);

    // Table header
    let y = 180;
    doc.fontSize(11).font('Helvetica-Bold');
    doc.text('Date', 100, y);
    doc.text('Category', 170, y);
    doc.text('Description', 270, y);
    doc.text('Amount', 450, y);

    // Table rows
    doc.font('Helvetica').fontSize(10);
    y += 20;
    expenses.forEach(expense => {
      doc.text(expense.date, 100, y);
      doc.text(expense.category, 170, y);
      doc.text(expense.description, 270, y);
      doc.text(`$${expense.amount.toFixed(2)}`, 450, y);
      y += 20;
    });

    doc.end();

    stream.on('finish', () => {
      res.download(filePath);
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;
