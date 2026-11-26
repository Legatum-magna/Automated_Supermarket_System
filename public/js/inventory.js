requireAuth(['admin']);
const form = document.getElementById('productForm');
const formTitle = document.getElementById('formTitle');
const productIdInput = document.getElementById('productId');
const barcodeInput = document.getElementById('barcode');
const nameInput = document.getElementById('name');
const priceInput = document.getElementById('price');
const stockQtyInput = document.getElementById('stock_qty');
const reorderLevelInput = document.getElementById('reorder_level');
const cancelEditBtn = document.getElementById('cancelEditBtn');
const feedbackEl = document.getElementById('feedback');
const tableBody = document.getElementById('productsTableBody');

let cachedProducts = [];

function showFeedback(message, isError = false) {
  feedbackEl.textContent = message;
  feedbackEl.style.color = isError ? '#b91c1c' : '#15803d';
}

function resetForm() {
  productIdInput.value = '';
  form.reset();
  formTitle.textContent = 'Add New Product';
  cancelEditBtn.classList.add('hidden');
}

function startEdit(product) {
  productIdInput.value = product.id;
  barcodeInput.value = product.barcode;
  nameInput.value = product.name;
  priceInput.value = product.price;
  stockQtyInput.value = product.stock_qty;
  reorderLevelInput.value = product.reorder_level;
  formTitle.textContent = `Edit Product #${product.id}`;
  cancelEditBtn.classList.remove('hidden');
  barcodeInput.focus();
}

function renderProducts(products) {
  if (!products.length) {
    tableBody.innerHTML = '<tr><td colspan="7">No products found.</td></tr>';
    return;
  }

  tableBody.innerHTML = products
    .map((p) => {
      const isLow = Number(p.stock_qty) <= Number(p.reorder_level);
      return `
        <tr class="${isLow ? 'low-stock-row' : ''}">
          <td>${p.id}</td>
          <td>${escapeHtml(p.barcode)}</td>
          <td>${escapeHtml(p.name)}</td>
          <td>${Number(p.price).toFixed(2)}</td>
          <td>${p.stock_qty}</td>
          <td>${p.reorder_level}</td>
          <td class="actions-cell">
            <button type="button" onclick="restockProduct(${p.id}, 10)">+10 Restock</button>
            <button type="button" onclick="editById(${p.id})">Edit</button>
            <button type="button" onclick="deleteProduct(${p.id})">Delete</button>
          </td>
        </tr>
      `;
    })
    .join('');
}

function escapeHtml(str) {
  return String(str)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

async function loadProducts() {
  try {
    const res = await fetch('/api/products');
    const data = await res.json();
    if (!data.ok) {
      throw new Error(data.error || 'Failed to load products');
    }
    cachedProducts = data.products;
    renderProducts(cachedProducts);
  } catch (err) {
    tableBody.innerHTML = `<tr><td colspan="7">Error: ${escapeHtml(err.message)}</td></tr>`;
  }
}

window.editById = function (id) {
  const item = cachedProducts.find((p) => p.id === id);
  if (item) startEdit(item);
};

window.restockProduct = async function (id, amount) {
  try {
    const res = await fetch(`/api/products/${id}/restock`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ amount })
    });
    const data = await res.json();
    if (!data.ok) throw new Error(data.error || 'Restock failed');
    showFeedback(data.message);
    await loadProducts();
  } catch (err) {
    showFeedback(err.message, true);
  }
};

window.deleteProduct = async function (id) {
  if (!confirm('Delete this product?')) return;
  try {
    const res = await fetch(`/api/products/${id}`, { method: 'DELETE' });
    const data = await res.json();
    if (!data.ok) throw new Error(data.error || 'Delete failed');
    showFeedback(data.message);
    await loadProducts();
  } catch (err) {
    showFeedback(err.message, true);
  }
};

form.addEventListener('submit', async (event) => {
  event.preventDefault();

  const payload = {
    barcode: barcodeInput.value.trim(),
    name: nameInput.value.trim(),
    price: Number(priceInput.value),
    stock_qty: Number(stockQtyInput.value),
    reorder_level: Number(reorderLevelInput.value)
  };

  const id = productIdInput.value;
  const url = id ? `/api/products/${id}` : '/api/products';
  const method = id ? 'PUT' : 'POST';

  try {
    const res = await fetch(url, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    const data = await res.json();
    if (!data.ok) throw new Error(data.error || 'Save failed');
    showFeedback(data.message);
    resetForm();
    await loadProducts();
  } catch (err) {
    showFeedback(err.message, true);
  }
});

cancelEditBtn.addEventListener('click', resetForm);

loadProducts();