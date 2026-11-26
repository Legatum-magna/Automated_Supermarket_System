require('dotenv').config();

const express = require('express');
const path = require('path');
const pool = require('./db');
const authRouter = require('./routes/auth');
const productsRouter = require('./routes/products');
const salesRouter = require('./routes/sales');
const reportsRouter = require('./routes/reports');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));
app.use('/api/auth', authRouter);
app.use('/api/products', productsRouter);
app.use('/api/sales', salesRouter);
app.use('/api/reports', reportsRouter);

app.get('/api/health', async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT COUNT(*) AS productCount FROM products');
    res.json({
      ok: true,
      message: 'Connected to MySQL successfully',
      productCount: rows[0].productCount
    });
  } catch (error) {
    console.error('Database connection failed:', error.message);
    res.status(500).json({ ok: false, error: 'Database connection failed' });
  }
});

app.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}`);
});