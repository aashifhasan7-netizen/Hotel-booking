/* =====================================================
   billing.js — Billing and Payment Logic
   ===================================================== */

let allBills = [];
let selectedPayMethod = 'Cash';
let currentBillId = null;

document.addEventListener('DOMContentLoaded', () => {
  Auth.requireAuth();
  loadBills();
  checkURLParam();
});

function checkURLParam() {
  const params = new URLSearchParams(window.location.search);
  const bookingId = parseInt(params.get('booking'));
  if (bookingId) {
    const bills = Store.get('bills') || [];
    const bill = bills.find(b => b.bookingId === bookingId);
    if (bill) setTimeout(() => viewBill(bill.id), 300);
  }
}

function loadBills() {
  allBills = Store.get('bills') || [];
  const bookings = Store.get('bookings') || [];

  const paid    = allBills.filter(b => b.paymentStatus === 'Paid').length;
  const pending = allBills.filter(b => b.paymentStatus === 'Pending').length;
  const revenue = allBills.filter(b => b.paymentStatus === 'Paid').reduce((s, b) => s + b.totalAmount, 0);

  document.getElementById('bill-total').textContent   = allBills.length;
  document.getElementById('bill-paid').textContent    = paid;
  document.getElementById('bill-pending').textContent = pending;
  document.getElementById('bill-revenue').textContent = Utils.formatCurrency(revenue);
  document.getElementById('bill-count').textContent   = allBills.length;

  renderBillList(allBills);
}

function renderBillList(bills) {
  const tbody = document.getElementById('bill-list-body');
  const bookings = Store.get('bookings') || [];

  if (!bills.length) {
    tbody.innerHTML = `<tr><td colspan="6"><div class="empty-state" style="padding:2rem;"><div class="empty-icon">🧾</div><h3>No bills found</h3></div></td></tr>`;
    return;
  }

  const statusColors = { 'Paid': 'success', 'Pending': 'danger', 'Partial': 'warning' };

  tbody.innerHTML = bills.map(bill => {
    const booking = bookings.find(b => b.id === bill.bookingId);
    return `
      <tr style="cursor:pointer;" onclick="viewBill(${bill.id})" id="bill-row-${bill.id}">
        <td><strong style="color:var(--primary)">BILL${String(bill.id).padStart(4,'0')}</strong></td>
        <td>#${bill.bookingId}</td>
        <td style="font-size:.82rem;">${booking ? booking.customerName : '—'}</td>
        <td><strong>${Utils.formatCurrency(bill.totalAmount)}</strong></td>
        <td><span class="badge badge-${statusColors[bill.paymentStatus] || 'primary'}">${bill.paymentStatus}</span></td>
        <td><button class="btn btn-sm btn-secondary" onclick="event.stopPropagation();viewBill(${bill.id})">View</button></td>
      </tr>`;
  }).join('');
}

function filterBills() {
  const status = document.getElementById('bill-filter').value;
  const filtered = status ? allBills.filter(b => b.paymentStatus === status) : allBills;
  renderBillList(filtered);
}

function viewBill(billId) {
  currentBillId = billId;
  const bills    = Store.get('bills')    || [];
  const bookings = Store.get('bookings') || [];
  const customers= Store.get('customers')|| [];
  const rooms    = Store.get('rooms')    || [];

  const bill    = bills.find(b => b.id === billId);
  if (!bill) return;

  const booking  = bookings.find(b => b.id === bill.bookingId);
  const customer = booking ? customers.find(c => c.id === booking.customerId) : null;
  const room     = booking ? rooms.find(r => r.id === booking.roomId) : null;

  // Highlight selected row
  document.querySelectorAll('[id^="bill-row-"]').forEach(r => r.style.background = '');
  const row = document.getElementById(`bill-row-${billId}`);
  if (row) row.style.background = 'var(--border-light)';

  const statusColors = { 'Paid': '#2E7D32', 'Pending': '#C62828', 'Partial': '#F57F17' };
  const statusIcons  = { 'Paid': '✅', 'Pending': '⏳', 'Partial': '⚠️' };

  const billHtml = `
    <div class="card">
      <div class="card-header">
        <div class="card-title">🧾 Invoice Details</div>
        <div style="display:flex;gap:.5rem;">
          ${bill.paymentStatus !== 'Paid' ? `<button class="btn btn-sm btn-success" onclick="openPayment(${bill.id})">💳 Pay Now</button>` : ''}
          <button class="btn btn-sm btn-primary" onclick="printBill(${bill.id})">🖨️ Print</button>
          <button class="btn btn-sm btn-secondary" onclick="downloadPDF(${bill.id})">⬇️ PDF</button>
        </div>
      </div>
      <div class="card-body">
        <!-- Bill Header -->
        <div class="bill-summary" id="printable-bill">
          <div class="bill-header">
            <div>
              <div class="bill-hotel-name">🏨 Hotel Grand</div>
              <div class="bill-hotel-sub">123 Hotel Lane, City — 📞 +91 98765 43210</div>
              <div class="bill-hotel-sub" style="margin-top:.2rem;">GST: 22AAAAA0000A1Z5</div>
            </div>
            <div style="text-align:right;">
              <div class="bill-no">Invoice No.<strong>BILL${String(bill.id).padStart(4,'0')}</strong></div>
              <div style="font-size:.78rem;opacity:.6;margin-top:.4rem;">Date: ${new Date().toLocaleDateString('en-IN')}</div>
              <div style="margin-top:.5rem;display:inline-flex;align-items:center;gap:.3rem;background:rgba(255,255,255,.15);padding:.3rem .7rem;border-radius:50px;font-size:.8rem;font-weight:700;">
                ${statusIcons[bill.paymentStatus]} ${bill.paymentStatus}
              </div>
            </div>
          </div>

          <div class="bill-details">
            <div><div class="bill-detail-label">Customer Name</div><div class="bill-detail-val">${customer ? customer.name : '—'}</div></div>
            <div><div class="bill-detail-label">Phone</div><div class="bill-detail-val">${customer ? customer.phone : '—'}</div></div>
            <div><div class="bill-detail-label">Room Number</div><div class="bill-detail-val">${booking ? `Room ${booking.roomNumber}` : '—'}</div></div>
            <div><div class="bill-detail-label">Room Type</div><div class="bill-detail-val">${booking ? booking.roomType : '—'}</div></div>
            <div><div class="bill-detail-label">Check-In</div><div class="bill-detail-val">${booking ? Utils.formatDate(booking.checkIn) : '—'}</div></div>
            <div><div class="bill-detail-label">Check-Out</div><div class="bill-detail-val">${booking ? Utils.formatDate(booking.checkOut) : '—'}</div></div>
            <div><div class="bill-detail-label">Total Days</div><div class="bill-detail-val">${booking ? `${booking.totalDays} Night${booking.totalDays > 1 ? 's' : ''}` : '—'}</div></div>
            <div><div class="bill-detail-label">Payment Mode</div><div class="bill-detail-val">${bill.paymentMethod || 'Not paid yet'}</div></div>
          </div>

          <div class="bill-breakdown">
            <div class="bill-row"><span>Room Charges (${booking ? booking.totalDays : 0} nights × ${Utils.formatCurrency(room ? room.price : 0)})</span><span>${Utils.formatCurrency(bill.amount)}</span></div>
            <div class="bill-row"><span>Extra Charges</span><span>${Utils.formatCurrency(bill.extraCharges)}</span></div>
            <div class="bill-row"><span>GST / Tax (18%)</span><span>${Utils.formatCurrency(bill.tax)}</span></div>
            <div class="bill-row total"><span>Grand Total</span><span>${Utils.formatCurrency(bill.totalAmount)}</span></div>
          </div>

          <div style="margin-top:1rem;font-size:.78rem;opacity:.6;text-align:center;">
            Thank you for choosing Hotel Grand! We hope to see you again. 🙏
          </div>
        </div>

        <!-- ID Proof Info -->
        ${customer ? `<div style="background:var(--bg);border-radius:var(--radius-sm);padding:.85rem 1rem;margin-top:1rem;font-size:.85rem;display:flex;gap:1.5rem;flex-wrap:wrap;">
          <div><span style="color:var(--text-muted);">Email:</span> ${customer.email || '—'}</div>
          <div><span style="color:var(--text-muted);">ID Proof:</span> ${customer.idProof}</div>
          <div><span style="color:var(--text-muted);">Address:</span> ${customer.address || '—'}</div>
        </div>` : ''}
      </div>
    </div>
  `;

  document.getElementById('bill-view-panel').innerHTML = billHtml;
}

function openPayment(billId) {
  const bills = Store.get('bills') || [];
  const bill = bills.find(b => b.id === billId);
  if (!bill) return;

  document.getElementById('pay-bill-id').value = billId;
  document.getElementById('pay-amount').textContent = Utils.formatCurrency(bill.totalAmount);
  selectPayMethod('Cash');
  Modal.open('payment-modal');
}

function selectPayMethod(method) {
  selectedPayMethod = method;
  ['Cash','Card','UPI'].forEach(m => {
    document.getElementById(`pm-${m.toLowerCase()}`).classList.toggle('selected', m === method);
  });
  document.getElementById('card-fields').classList.toggle('hidden', method !== 'Card');
  document.getElementById('upi-fields').classList.toggle('hidden', method !== 'UPI');
}

function formatCard(input) {
  let v = input.value.replace(/\D/g, '').substring(0,16);
  input.value = v.replace(/(.{4})/g, '$1 ').trim();
}

function processPayment() {
  const billId = parseInt(document.getElementById('pay-bill-id').value);
  const status = document.getElementById('pay-status').value;
  const bills = Store.get('bills') || [];
  const idx = bills.findIndex(b => b.id === billId);
  if (idx === -1) return;

  bills[idx].paymentStatus = status;
  bills[idx].paymentMethod = selectedPayMethod;
  Store.set('bills', bills);

  Modal.close('payment-modal');
  Toast.success(`Payment of ${Utils.formatCurrency(bills[idx].totalAmount)} processed via ${selectedPayMethod}!`);
  loadBills();
  viewBill(billId);
}

function printBill(billId) {
  window.print();
}

function downloadPDF(billId) {
  const bills    = Store.get('bills')    || [];
  const bookings = Store.get('bookings') || [];
  const customers= Store.get('customers')|| [];

  const bill    = bills.find(b => b.id === billId);
  const booking = bill ? bookings.find(b => b.id === bill.bookingId) : null;
  const customer= booking ? customers.find(c => c.id === booking.customerId) : null;

  // Create printable HTML and trigger print for PDF
  const printContent = document.getElementById('printable-bill')?.outerHTML || '';
  const w = window.open('', '_blank');
  w.document.write(`
    <html><head><title>Invoice BILL${String(billId).padStart(4,'0')}</title>
    <style>
      body{font-family:Arial,sans-serif;padding:20px;background:#fff;}
      .bill-summary{background:#1565C0;color:#fff;border-radius:12px;padding:1.5rem;}
      .bill-header{display:flex;justify-content:space-between;margin-bottom:1rem;}
      .bill-details{display:grid;grid-template-columns:1fr 1fr;gap:.5rem;margin-bottom:1rem;}
      .bill-detail-label{font-size:.7rem;opacity:.6;margin-bottom:.1rem;}
      .bill-detail-val{font-size:.85rem;}
      .bill-breakdown{background:rgba(255,255,255,.1);border-radius:8px;padding:1rem;}
      .bill-row{display:flex;justify-content:space-between;padding:.3rem 0;font-size:.85rem;}
      .bill-row.total{border-top:1px solid rgba(255,255,255,.2);font-weight:800;font-size:1rem;margin-top:.5rem;padding-top:.75rem;}
    </style></head>
    <body>${printContent}</body></html>`);
  w.document.close();
  setTimeout(() => { w.print(); w.close(); }, 300);
  Toast.info('PDF download triggered!');
}
