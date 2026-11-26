const express = require('express');
const pool = require('../db');

const router = express.Router();

// POST /api/sales - Process checkout inside a MySQL transaction
router.post('/', async (req, res) => {
  const { cashier_id = 2, items, payment_method = 'Cash', amount_paid = null } = req.body;

  if (!Array.isArray(items) || items.length === 0) {
    return res.status(400).json({ ok: false, error: 'Cart cannot be empty' });
  }

  const parsedCashierId = Number(cashier_id);
  if (!Number.isInteger(parsedCashierId) || parsedCashierId <= 0) {
    return res.status(400).json({ ok: false, error: 'Invalid cashier ID' });
  }

  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();

    // Verify cashier exists in users table
    const [cashiers] = await connection.query(
      'SELECT id, username FROM users WHERE id = ?',
      [parsedCashierId]
    );
    if (cashiers.length === 0) {
      await connection.rollback();
      return res.status(400).json({ ok: false, error: 'Cashier account not found' });
    }

    let computedTotal = 0;
    const verifiedItems = [];

    for (const rawItem of items) {
      const productId = Number(rawItem.product_id);
      const qty = Number(rawItem.quantity);

      if (!Number.isInteger(productId) || productId <= 0 || !Number.isInteger(qty) || qty <= 0) {
        await connection.rollback();
        return res.status(400).json({ ok: false, error: 'Invalid item ID or quantity in cart' });
      }

      // Lock product row during transaction to prevent concurrent stock race conditions
      const [products] = await connection.query(
        'SELECT id, barcode, name, price, stock_qty, reorder_level FROM products WHERE id = ? FOR UPDATE',
        [productId]
      );

      if (products.length === 0) {
        await connection.rollback();
        return res.status(404).json({ ok: false, error: `Product ID ${productId} not found` });
      }

      const product = products[0];
      if (Number(product.stock_qty) < qty) {
        await connection.rollback();
        return res.status(409).json({
          ok: false,
          error: `Insufficient stock for "${product.name}" (Available: ${product.stock_qty}, Requested: ${qty})`
        });
      }

      const unitPrice = Number(product.price);
      const subtotal = Number((unitPrice * qty).toFixed(2));
      computedTotal = Number((computedTotal + subtotal).toFixed(2));

      verifiedItems.push({
        product_id: product.id,
        barcode: product.barcode,
        name: product.name,
        unit_price: unitPrice,
        quantity: qty,
        subtotal
      });
    }

    // Validate cash tendered if Cash payment and amount_paid provided
    let changeDue = 0;
    if (payment_method === 'Cash' && amount_paid !== null && amount_paid !== '') {
      const paid = Number(amount_paid);
      if (Number.isNaN(paid) || paid < computedTotal) {
        await connection.rollback();
        return res.status(400).json({ ok: false, error: 'Cash tendered is less than total amount' });
      }
      changeDue = Number((paid - computedTotal).toFixed(2));
    }

    // Insert into sales
    const [saleResult] = await connection.query(
      'INSERT INTO sales (cashier_id, total_amount) VALUES (?, ?)',
      [parsedCashierId, computedTotal]
    );
    const saleId = saleResult.insertId;

    // Insert sale_items and decrement products.stock_qty
    for (const item of verifiedItems) {
      await connection.query(
        'INSERT INTO sale_items (sale_id, product_id, quantity, subtotal) VALUES (?, ?, ?, ?)',
        [saleId, item.product_id, item.quantity, item.subtotal]
      );

      await connection.query(
        'UPDATE products SET stock_qty = stock_qty - ? WHERE id = ?',
        [item.quantity, item.product_id]
      );
    }

    const [saleRows] = await connection.query(
      'SELECT id, cashier_id, total_amount, sale_date FROM sales WHERE id = ?',
      [saleId]
    );

    await connection.commit();

    res.status(201).json({
      ok: true,
      message: 'Sale completed and stock updated',
      receipt: {
        sale_id: saleId,
        cashier_id: parsedCashierId,
        cashier_name: cashiers[0].username,
        sale_date: saleRows[0].sale_date,
        payment_method,
        total_amount: computedTotal,
        change_due: changeDue,
        items: verifiedItems
      }
    });
  } catch (err) {
    await connection.rollback();
    console.error('Checkout transaction error:', err.message);
    res.status(500).json({ ok: false, error: 'Checkout failed; transaction rolled back' });
  } finally {
    connection.release();
  }
});

module.exports = router;