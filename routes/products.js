const express = require('express');
const pool = require('../db');

const router = express.Router();

// GET /api/products - List all products
router.get('/', async (req, res) => {
  try {
    const [rows] = await pool.query(
      'SELECT id, barcode, name, price, stock_qty, reorder_level FROM products ORDER BY id ASC'
    );
    res.json({ ok: true, products: rows });
  } catch (err) {
    console.error('Error fetching products:', err.message);
    res.status(500).json({ ok: false, error: 'Failed to load products' });
  }
});

// POST /api/products - Add a new product
router.post('/', async (req, res) => {
  const { barcode, name, price, stock_qty, reorder_level } = req.body;

  if (!barcode || !name || price === undefined || stock_qty === undefined || reorder_level === undefined) {
    return res.status(400).json({ ok: false, error: 'All product fields are required' });
  }

  const parsedPrice = Number(price);
  const parsedStock = Number(stock_qty);
  const parsedReorder = Number(reorder_level);

  if (Number.isNaN(parsedPrice) || parsedPrice < 0 || !Number.isInteger(parsedStock) || parsedStock < 0 || !Number.isInteger(parsedReorder) || parsedReorder < 0) {
    return res.status(400).json({ ok: false, error: 'Invalid numeric values for price, stock, or reorder level' });
  }

  try {
    const [result] = await pool.query(
      'INSERT INTO products (barcode, name, price, stock_qty, reorder_level) VALUES (?, ?, ?, ?, ?)',
      [String(barcode).trim(), String(name).trim(), parsedPrice, parsedStock, parsedReorder]
    );
    res.status(201).json({ ok: true, id: result.insertId, message: 'Product added' });
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ ok: false, error: 'A product with that barcode already exists' });
    }
    console.error('Error adding product:', err.message);
    res.status(500).json({ ok: false, error: 'Failed to add product' });
  }
});

// PUT /api/products/:id - Edit product details
router.put('/:id', async (req, res) => {
  const productId = Number(req.params.id);
  const { barcode, name, price, stock_qty, reorder_level } = req.body;

  if (!Number.isInteger(productId) || productId <= 0) {
    return res.status(400).json({ ok: false, error: 'Invalid product ID' });
  }

  const parsedPrice = Number(price);
  const parsedStock = Number(stock_qty);
  const parsedReorder = Number(reorder_level);

  if (!barcode || !name || Number.isNaN(parsedPrice) || parsedPrice < 0 || !Number.isInteger(parsedStock) || parsedStock < 0 || !Number.isInteger(parsedReorder) || parsedReorder < 0) {
    return res.status(400).json({ ok: false, error: 'Invalid product fields' });
  }

  try {
    const [result] = await pool.query(
      'UPDATE products SET barcode = ?, name = ?, price = ?, stock_qty = ?, reorder_level = ? WHERE id = ?',
      [String(barcode).trim(), String(name).trim(), parsedPrice, parsedStock, parsedReorder, productId]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ ok: false, error: 'Product not found' });
    }

    res.json({ ok: true, message: 'Product updated' });
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ ok: false, error: 'Barcode already used by another product' });
    }
    console.error('Error updating product:', err.message);
    res.status(500).json({ ok: false, error: 'Failed to update product' });
  }
});

// PATCH /api/products/:id/restock - Add stock quantity (defaults to +10)
router.patch('/:id/restock', async (req, res) => {
  const productId = Number(req.params.id);
  const amount = req.body && req.body.amount !== undefined ? Number(req.body.amount) : 10;

  if (!Number.isInteger(productId) || productId <= 0 || !Number.isInteger(amount) || amount <= 0) {
    return res.status(400).json({ ok: false, error: 'Invalid product ID or restock amount' });
  }

  try {
    const [result] = await pool.query(
      'UPDATE products SET stock_qty = stock_qty + ? WHERE id = ?',
      [amount, productId]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ ok: false, error: 'Product not found' });
    }

    res.json({ ok: true, message: `Restocked +${amount} units` });
  } catch (err) {
    console.error('Error restocking product:', err.message);
    res.status(500).json({ ok: false, error: 'Failed to restock product' });
  }
});

// DELETE /api/products/:id - Delete a product
router.delete('/:id', async (req, res) => {
  const productId = Number(req.params.id);

  if (!Number.isInteger(productId) || productId <= 0) {
    return res.status(400).json({ ok: false, error: 'Invalid product ID' });
  }

  try {
    const [result] = await pool.query('DELETE FROM products WHERE id = ?', [productId]);

    if (result.affectedRows === 0) {
      return res.status(404).json({ ok: false, error: 'Product not found' });
    }

    res.json({ ok: true, message: 'Product deleted' });
  } catch (err) {
    if (err.code === 'ER_ROW_IS_REFERENCED_2') {
      return res.status(409).json({ ok: false, error: 'Cannot delete a product that already has sales records' });
    }
    console.error('Error deleting product:', err.message);
    res.status(500).json({ ok: false, error: 'Failed to delete product' });
  }
});

module.exports = router;