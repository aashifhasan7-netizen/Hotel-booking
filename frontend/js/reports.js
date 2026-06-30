/* =====================================================
   reports.js — Reports and Analytics Logic
   ===================================================== */

document.addEventListener('DOMContentLoaded', () => {
  Auth.requireAuth();
  loadReports();
});

function loadReports() {
  const rooms     = Store.get('rooms')     || [];
  const customers = Store.get('customers') || [];
  const bookings  = Store.get('bookings')  || [];
  const bills     = Store.get('bills')     || [];

  // 1. Set summary metrics
  document.getElementById('rep-rooms').textContent = rooms.length;
  document.getElementById('rep-customers').textContent = customers.length;
  document.getElementById('rep-bookings').textContent = bookings.length;

  const totalRev = bills.filter(b => b.paymentStatus === 'Paid').reduce((sum, b) => sum + b.totalAmount, 0);
  document.getElementById('rep-revenue').textContent = Utils.formatCurrency(totalRev);

  // 2. Render charts
  renderMonthlyBookingsChart(bookings);
  renderMonthlyRevenueChart(bills, bookings);

  // 3. Render reports
  renderRoomTypeReport(rooms, bookings);
  renderPaymentStatusReport(bills);

  // 4. Render tables
  renderTopCustomers(bookings, bills);
  renderBookingStatusSummary(bookings);
}

function renderMonthlyBookingsChart(bookings) {
  const months = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  const counts = Array(12).fill(0);
  bookings.forEach(b => {
    const m = new Date(b.checkIn).getMonth();
    if (!isNaN(m)) counts[m]++;
  });

  const max = Math.max(...counts, 1);
  const container = document.getElementById('monthly-chart');
  if (!container) return;

  container.innerHTML = '';
  months.forEach((month, i) => {
    const pct = Math.round((counts[i] / max) * 100);
    const wrap = document.createElement('div');
    wrap.className = 'chart-bar-wrap';
    wrap.innerHTML = `
      <div class="chart-bar" data-val="${counts[i]} bookings" style="height:0%;background:${counts[i] > 0 ? 'linear-gradient(180deg,#42A5F5,#1565C0)' : '#E3F2FD'}"></div>
      <span class="chart-label">${month}</span>
    `;
    container.appendChild(wrap);
    setTimeout(() => { wrap.querySelector('.chart-bar').style.height = pct + '%'; }, 100 + i * 40);
  });
}

function renderMonthlyRevenueChart(bills, bookings) {
  const months = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  const revs = Array(12).fill(0);

  bills.forEach(bill => {
    if (bill.paymentStatus === 'Paid') {
      const bkg = bookings.find(b => b.id === bill.bookingId);
      if (bkg) {
        const m = new Date(bkg.checkIn).getMonth();
        if (!isNaN(m)) revs[m] += bill.totalAmount;
      }
    }
  });

  const max = Math.max(...revs, 1);
  const container = document.getElementById('revenue-chart');
  if (!container) return;

  container.innerHTML = '';
  months.forEach((month, i) => {
    const pct = Math.round((revs[i] / max) * 100);
    const wrap = document.createElement('div');
    wrap.className = 'chart-bar-wrap';
    wrap.innerHTML = `
      <div class="chart-bar" data-val="₹${revs[i]}" style="height:0%;background:${revs[i] > 0 ? 'linear-gradient(180deg,#81C784,#2E7D32)' : '#E8F5E9'}"></div>
      <span class="chart-label">${month}</span>
    `;
    container.appendChild(wrap);
    setTimeout(() => { wrap.querySelector('.chart-bar').style.height = pct + '%'; }, 100 + i * 40);
  });
}

function renderRoomTypeReport(rooms, bookings) {
  const container = document.getElementById('room-type-report');
  if (!container) return;

  const typeCounts = {};
  const typeOccupied = {};

  rooms.forEach(r => {
    typeCounts[r.type] = (typeCounts[r.type] || 0) + 1;
    if (r.status === 'Occupied') {
      typeOccupied[r.type] = (typeOccupied[r.type] || 0) + 1;
    }
  });

  const colors = { 'Single Room': '#1565C0', 'Double Room': '#2E7D32', 'Deluxe Room': '#F57F17', 'Suite Room': '#7B1FA2' };

  let html = '<div style="display:flex;flex-direction:column;gap:1rem;">';
  Object.keys(typeCounts).forEach(type => {
    const total = typeCounts[type];
    const occ = typeOccupied[type] || 0;
    const pct = Math.round((occ / total) * 100);
    html += `
      <div>
        <div style="display:flex;justify-content:space-between;font-size:.85rem;margin-bottom:.3rem;">
          <span><strong>${type}</strong> (${occ}/${total} Occupied)</span>
          <span><strong>${pct}%</strong></span>
        </div>
        <div style="height:10px;background:var(--border-light);border-radius:5px;overflow:hidden;">
          <div style="height:100%;background:${colors[type] || 'var(--primary)'};width:0%;transition:width 1s;" data-w="${pct}%"></div>
        </div>
      </div>
    `;
  });
  html += '</div>';
  container.innerHTML = html;

  setTimeout(() => {
    container.querySelectorAll('[data-w]').forEach(el => el.style.width = el.dataset.w);
  }, 200);
}

function renderPaymentStatusReport(bills) {
  const container = document.getElementById('payment-status-report');
  if (!container) return;

  const counts = { 'Paid': 0, 'Pending': 0, 'Partial': 0 };
  bills.forEach(b => {
    if (counts[b.paymentStatus] !== undefined) counts[b.paymentStatus]++;
  });

  const total = bills.length || 1;
  const colors = { 'Paid': '#4CAF50', 'Pending': '#EF5350', 'Partial': '#FFC107' };

  let html = '<div style="display:flex;flex-direction:column;gap:1rem;">';
  Object.entries(counts).forEach(([status, count]) => {
    const pct = Math.round((count / total) * 100);
    html += `
      <div>
        <div style="display:flex;justify-content:space-between;font-size:.85rem;margin-bottom:.3rem;">
          <span><strong>${status}</strong> (${count} bills)</span>
          <span><strong>${pct}%</strong></span>
        </div>
        <div style="height:10px;background:var(--border-light);border-radius:5px;overflow:hidden;">
          <div style="height:100%;background:${colors[status]};width:0%;transition:width 1s;" data-w="${pct}%"></div>
        </div>
      </div>
    `;
  });
  html += '</div>';
  container.innerHTML = html;

  setTimeout(() => {
    container.querySelectorAll('[data-w]').forEach(el => el.style.width = el.dataset.w);
  }, 200);
}

function renderTopCustomers(bookings, bills) {
  const tbody = document.getElementById('top-customers-body');
  if (!tbody) return;

  const custStats = {};
  bookings.forEach(b => {
    if (!custStats[b.customerName]) {
      custStats[b.customerName] = { count: 0, revenue: 0 };
    }
    custStats[b.customerName].count++;
    const bill = bills.find(x => x.bookingId === b.id);
    if (bill && bill.paymentStatus === 'Paid') {
      custStats[b.customerName].revenue += bill.totalAmount;
    }
  });

  const sorted = Object.entries(custStats)
    .sort((a, b) => b[1].count - a[1].count)
    .slice(0, 5);

  if (!sorted.length) {
    tbody.innerHTML = `<tr><td colspan="4" class="text-center" style="padding:1rem;color:var(--text-muted);">No records found</td></tr>`;
    return;
  }

  tbody.innerHTML = sorted.map(([name, stat], idx) => `
    <tr>
      <td><strong>${idx + 1}</strong></td>
      <td><strong>${name}</strong></td>
      <td>${stat.count} bookings</td>
      <td><strong style="color:var(--success)">${Utils.formatCurrency(stat.revenue)}</strong></td>
    </tr>
  `).join('');
}

function renderBookingStatusSummary(bookings) {
  const tbody = document.getElementById('booking-status-body');
  if (!tbody) return;

  const counts = { 'Booked': 0, 'Checked-In': 0, 'Checked-Out': 0 };
  bookings.forEach(b => {
    if (counts[b.status] !== undefined) counts[b.status]++;
  });

  const total = bookings.length || 1;
  const labels = { 'Booked': 'Upcoming / Booked', 'Checked-In': 'Currently Checked-In', 'Checked-Out': 'Checked-Out / Completed' };
  const badges = { 'Booked': 'info', 'Checked-In': 'success', 'Checked-Out': 'warning' };

  tbody.innerHTML = Object.entries(counts).map(([status, count]) => {
    const pct = Math.round((count / total) * 100);
    return `
      <tr>
        <td><span class="badge badge-${badges[status]}">${labels[status]}</span></td>
        <td><strong>${count}</strong></td>
        <td><strong>${pct}%</strong></td>
      </tr>
    `;
  }).join('');
}
