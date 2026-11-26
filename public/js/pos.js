const skuForm = document.getElementById('skuForm');
const skuInput = document.getElementById('skuInput');
const productSelect = document.getElementById('productSelect');
const addSelectedBtn = document.getElementById('addSelectedBtn');
const posFeedback = document.getElementById('posFeedback');
const cartBody = document.getElementById('cartBody');
const cartTotalEl = document.getElementById('cartTotal');
const paymentMethodSelect = document.getElementById('paymentMethod');
const cashTenderedGroup = document.getElementById('cashTenderedGroup');
const amountPaidInput = document.getElementById('amountPaid');
const changeDueEl = document.getElementById('changeDue');
const completeSaleBtn = document.getElementById('completeSaleBtn');

const activeUser = requireAuth(['admin', 'cashier']);
if (activeUser && activeUser.role !== 'admin') {
  const dashLink = document.getElementById('adminDashLink');
  const invLink = document.getElementById('adminInvLink');
  if (dashLink) dashLink.classList.add('hidden');
  if (invLink) invLink.classList.add('hidden');
}

const receiptModal = document.getElementById('receiptModal');
const receiptBody = document.getElementById('receiptBody');
const printReceiptBtn = document.getElementById('printReceiptBtn');
const closeReceiptBtn = document.getElementById('closeReceiptBtn');

let products = [];
let cart = []; // { product_id, barcode, name, price, stock_qty, quantity }

function showPosFeedback(message, isError = false) {
  posFeedback.textContent = message;
  posFeedback.style.color = isError ? '#b91c1c' : '#15803d';
}

function escapeHtml(str) {
  return String(str)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

function getCartTotal() {
  return cart.reduce((sum, item) => sum + Number(item.price) * item.quantity, 0);
}

function updatePaymentSummary() {
  const total = getCartTotal();
  cartTotalEl.textContent = total.toFixed(2);

  const isCash = paymentMethodSelect.value === 'Cash';
  cashTenderedGroup.classList.toggle('hidden', !isCash);

  if (!isCash) {
    changeDueEl.textContent = '0.00';
    return;
  }

  const paid = Number(amountPaidInput.value);
  if (!Number.isNaN(paid) && amountPaidInput.value !== '' && paid >= total) {
    changeDueEl.textContent = (paid - total).toFixed(2);
  } else {
    changeDueEl.textContent = '0.00';
  }
}

function renderProductDropdown() {
  productSelect.innerHTML = '<option value="">-- Or choose a product --</option>';
  for (const p of products) {
    const option = document.createElement('option');
    option.value = p.id;
    option.textContent = `${p.barcode} — ${p.name} (${Number(p.price).toFixed(2)} | Stock: ${p.stock_qty})`;
    productSelect.appendChild(option);
  }
}

function addProductToCart(product) {
  if (!product) {
    showPosFeedback('Product not found.', true);
    return;
  }

  if (Number(product.stock_qty) <= 0) {
    showPosFeedback(`"${product.name}" is out of stock.`, true);
    return;
  }

  const existing = cart.find((item) => item.product_id === product.id);
  const currentQty = existing ? existing.quantity : 0;

  if (currentQty + 1 > Number(product.stock_qty)) {
    showPosFeedback(`Only ${product.stock_qty} unit(s) of "${product.name}" available in stock.`, true);
    return;
  }

  if (existing) {
    existing.quantity += 1;
  } else {
    cart.push({
      product_id: product.id,
      barcode: product.barcode,
      name: product.name,
      price: Number(product.price),
      stock_qty: Number(product.stock_qty),
      quantity: 1
    });
  }

  showPosFeedback(`Added "${product.name}" to cart.`);
  renderCart();
}

window.changeCartQty = function (productId, delta) {
  const item = cart.find((c) => c.product_id === productId);
  if (!item) return;

  const nextQty = item.quantity + delta;
  if (nextQty <= 0) {
    cart = cart.filter((c) => c.product_id !== productId);
  } else if (nextQty > item.stock_qty) {
    showPosFeedback(`Cannot exceed available stock (${item.stock_qty}) for "${item.name}".`, true);
    return;
  } else {
    item.quantity = nextQty;
  }

  renderCart();
};

window.removeCartItem = function (productId) {
  cart = cart.filter((c) => c.product_id !== productId);
  renderCart();
};

function renderCart() {
  if (!cart.length) {
    cartBody.innerHTML = '<tr><td colspan="7">Cart is empty.</td></tr>';
    updatePaymentSummary();
    return;
  }

  cartBody.innerHTML = cart
    .map((item) => {
      const subtotal = item.price * item.quantity;
      return `
        <tr>
          <td>${escapeHtml(item.barcode)}</td>
          <td>${escapeHtml(item.name)}</td>
          <td>${item.price.toFixed(2)}</td>
          <td>${item.stock_qty}</td>
          <td>
            <button type="button" onclick="changeCartQty(${item.product_id}, -1)">-</button>
            <span class="qty-badge">${item.quantity}</span>
            <button type="button" onclick="changeCartQty(${item.product_id}, 1)">+</button>
          </td>
          <td>${subtotal.toFixed(2)}</td>
          <td><button type="button" onclick="removeCartItem(${item.product_id})">Remove</button></td>
        </tr>
      `;
    })
    .join('');

  updatePaymentSummary();
}

function showReceiptModal(receipt) {
  const rowsHtml = receipt.items
    .map(
      (i) => `
      <tr>
        <td>${escapeHtml(i.name)} (${escapeHtml(i.barcode)})</td>
        <td>${i.quantity}</td>
        <td>${Number(i.unit_price).toFixed(2)}</td>
        <td>${Number(i.subtotal).toFixed(2)}</td>
      </tr>
    `
    )
    .join('');

  receiptBody.innerHTML = `
    <p><strong>Sale ID:</strong> #${receipt.sale_id}</p>
    <p><strong>Date:</strong> ${new Date(receipt.sale_date).toLocaleString()}</p>
    <p><strong>Cashier:</strong> ${escapeHtml(receipt.cashier_name)} (ID: ${receipt.cashier_id})</p>
    <p><strong>Payment:</strong> ${escapeHtml(receipt.payment_method)}</p>
    <table>
      <thead>
        <tr><th>Item</th><th>Qty</th><th>Price</th><th>Subtotal</th></tr>
      </thead>
      <tbody>${rowsHtml}</tbody>
    </table>
    <p class="receipt-total"><strong>Total: ${Number(receipt.total_amount).toFixed(2)}</strong></p>
    ${
      receipt.payment_method === 'Cash'
        ? `<p><strong>Change Due:</strong> ${Number(receipt.change_due).toFixed(2)}</p>`
        : ''
    }
  `;

  receiptModal.classList.remove('hidden');
}

async function loadProducts() {
  try {
    const res = await fetch('/api/products');
    const data = await res.json();
    if (!data.ok) throw new Error(data.error || 'Could not load products');
    products = data.products;
    renderProductDropdown();
  } catch (err) {
    showPosFeedback(err.message, true);
  }
}

skuForm.addEventListener('submit', (event) => {
  event.preventDefault();
  const code = skuInput.value.trim();
  if (!code) return;

  const found = products.find((p) => String(p.barcode).toLowerCase() === code.toLowerCase());
  addProductToCart(found);
  skuInput.value = '';
  skuInput.focus();
});

addSelectedBtn.addEventListener('click', () => {
  const id = Number(productSelect.value);
  const found = products.find((p) => p.id === id);
  addProductToCart(found);
});

paymentMethodSelect.addEventListener('change', updatePaymentSummary);
amountPaidInput.addEventListener('input', updatePaymentSummary);

completeSaleBtn.addEventListener('click', async () => {
  if (!cart.length) {
    showPosFeedback('Add at least one item to the cart before completing a sale.', true);
    return;
  }

  const payload = {
    cashier_id: activeUser ? activeUser.id : 2,
    payment_method: paymentMethodSelect.value,
    amount_paid: paymentMethodSelect.value === 'Cash' && amountPaidInput.value !== '' ? Number(amountPaidInput.value) : null,
    items: cart.map((item) => ({
      product_id: item.product_id,
      quantity: item.quantity
    }))
  };

  completeSaleBtn.disabled = true;
  try {
    const res = await fetch('/api/sales', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    const data = await res.json();
    if (!data.ok) throw new Error(data.error || 'Checkout failed');

    showPosFeedback(`Sale #${data.receipt.sale_id} completed!`);
    showReceiptModal(data.receipt);

    cart = [];
    amountPaidInput.value = '';
    renderCart();
    await loadProducts();
  } catch (err) {
    showPosFeedback(err.message, true);
  } finally {
    completeSaleBtn.disabled = false;
  }
});

printReceiptBtn.addEventListener('click', () => window.print());
closeReceiptBtn.addEventListener('click', () => receiptModal.classList.add('hidden'));

loadProducts();
skuInput.focus();