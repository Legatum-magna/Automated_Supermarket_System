const express = require('express');
const pool = require('../db');

const router = express.Router();

// GET /api/reports/dashboard - Today's summary, low-stock items, top items, and recent sales
router.get('/dashboard', async (req, res) => {
  try {
    const [[todayStats]] = await pool.query(`
      SELECT
        COALESCE(SUM(total_amount), 0) AS today_revenue,
        COUNT(*) AS today_transactions
      FROM sales
      WHERE DATE(sale_date) = CURDATE()
    `);

    const [[todayItemsStats]] = await pool.query(`
      SELECT
        COALESCE(SUM(si.quantity), 0) AS today_items_sold
      FROM sale_items si
      INNER JOIN sales s ON s.id = si.sale_id
      WHERE DATE(s.sale_date) = CURDATE()
    `);

    const [lowStockItems] = await pool.query(`
      SELECT id, barcode, name, price, stock_qty, reorder_level
      FROM products
      WHERE stock_qty <= reorder_level
      ORDER BY stock_qty ASC, name ASC
    `);

    const [topProducts] = await pool.query(`
      SELECT
        p.id,
        p.barcode,
        p.name,
        COALESCE(SUM(si.quantity), 0) AS total_qty_sold,
        COALESCE(SUM(si.subtotal), 0) AS total_revenue
      FROM products p
      LEFT JOIN sale_items si ON si.product_id = p.id
      GROUP BY p.id, p.barcode, p.name
      HAVING total_qty_sold > 0
      ORDER BY total_qty_sold DESC, total_revenue DESC
      LIMIT 5
    `);

    const [recentSales] = await pool.query(`
      SELECT
        s.id,
        s.total_amount,
        s.sale_date,
        u.username AS cashier_name,
        COALESCE(SUM(si.quantity), 0) AS item_count
      FROM sales s
      INNER JOIN users u ON u.id = s.cashier_id
      LEFT JOIN sale_items si ON si.sale_id = s.id
      GROUP BY s.id, s.total_amount, s.sale_date, u.username
      ORDER BY s.sale_date DESC, s.id DESC
      LIMIT 10
    `);

    res.json({
      ok: true,
      summary: {
        today_revenue: Number(todayStats.today_revenue).toFixed(2),
        today_transactions: Number(todayStats.today_transactions),
        today_items_sold: Number(todayItemsStats.today_items_sold),
        low_stock_count: lowStockItems.length
      },
      lowStockItems,
      topProducts,
      recentSales
    });
  } catch (err) {
    console.error('Error loading dashboard reports:', err.message);
    res.status(500).json({ ok: false, error: 'Failed to load dashboard report data' });
  }
});

module.exports = router;