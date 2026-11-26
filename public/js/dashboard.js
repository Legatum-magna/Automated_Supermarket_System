requireAuth(['admin']);
const todayRevenueEl = document.getElementById('todayRevenue');
const todayTransactionsEl = document.getElementById('todayTransactions');
const todayItemsSoldEl = document.getElementById('todayItemsSold');
const lowStockCountEl = document.getElementById('lowStockCount');
const dashFeedbackEl = document.getElementById('dashFeedback');

const lowStockBody = document.getElementById('lowStockBody');
const topProductsBody = document.getElementById('topProductsBody');
const recentSalesBody = document.getElementById('recentSalesBody');

function escapeHtml(str) {
  return String(str)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

function renderLowStock(items) {
  if (!items.length) {
    lowStockBody.innerHTML = '<tr><td colspan="6">No items at or below reorder level.</td></tr>';
    return;
  }

  lowStockBody.innerHTML = items
    .map(
      (item) => `
      <tr class="low-stock-row">
        <td>${escapeHtml(item.barcode)}</td>
        <td>${escapeHtml(item.name)}</td>
        <td>${Number(item.price).toFixed(2)}</td>
        <td><strong>${item.stock_qty}</strong></td>
        <td>${item.reorder_level}</td>
        <td><span class="alert-badge">Restock Needed</span></td>
      </tr>
    `
    )
    .join('');
}

function renderTopProducts(items) {
  if (!items.length) {
    topProductsBody.innerHTML = '<tr><td colspan="4">No sales recorded yet.</td></tr>';
    return;
  }

  topProductsBody.innerHTML = items
    .map(
      (item) => `
      <tr>
        <td>${escapeHtml(item.barcode)}</td>
        <td>${escapeHtml(item.name)}</td>
        <td>${item.total_qty_sold}</td>
        <td>${Number(item.total_revenue).toFixed(2)}</td>
      </tr>
    `
    )
    .join('');
}

function renderRecentSales(sales) {
  if (!sales.length) {
    recentSalesBody.innerHTML = '<tr><td colspan="5">No sales yet.</td></tr>';
    return;
  }

  recentSalesBody.innerHTML = sales
    .map(
      (sale) => `
      <tr>
        <td>#${sale.id}</td>
        <td>${escapeHtml(sale.cashier_name)}</td>
        <td>${sale.item_count}</td>
        <td>${Number(sale.total_amount).toFixed(2)}</td>
        <td>${new Date(sale.sale_date).toLocaleString()}</td>
      </tr>
    `
    )
    .join('');
}

async function loadDashboard() {
  try {
    const res = await fetch('/api/reports/dashboard');
    const data = await res.json();
    if (!data.ok) throw new Error(data.error || 'Failed to load dashboard');

    todayRevenueEl.textContent = data.summary.today_revenue;
    todayTransactionsEl.textContent = data.summary.today_transactions;
    todayItemsSoldEl.textContent = data.summary.today_items_sold;
    lowStockCountEl.textContent = data.summary.low_stock_count;

    renderLowStock(data.lowStockItems);
    renderTopProducts(data.topProducts);
    renderRecentSales(data.recentSales);
  } catch (err) {
    dashFeedbackEl.textContent = `Error: ${err.message}`;
    dashFeedbackEl.style.color = '#b91c1c';
  }
}

loadDashboard();