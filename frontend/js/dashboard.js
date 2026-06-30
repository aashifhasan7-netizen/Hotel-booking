/* =====================================================
   dashboard.js — Dashboard page logic
   ===================================================== */

document.addEventListener('DOMContentLoaded', () => {
  Auth.requireAuth();
  const user = Auth.getUser();

  // Welcome name
  const wn = document.getElementById('welcome-name');
  if (wn && user) wn.textContent = user.name.split(' ')[0];

  loadDashboard();
});

function loadDashboard() {
  const rooms     = Store.get('rooms')     || [];
  const customers = Store.get('customers') || [];
  const bookings  = Store.get('bookings')  || [];
  const bills     = Store.get('bills')     || [];

  const totalRooms   = rooms.length;
  const available    = rooms.filter(r => r.status === 'Available').length;
  const occupied     = rooms.filter(r => r.status === 'Occupied').length;
  const todayDate    = Utils.today();
  const todayBkgs    = bookings.filter(b => b.checkIn === todayDate || b.status === 'Booked').length;
  const revenue      = bills.filter(b => b.paymentStatus === 'Paid').reduce((sum, b) => sum + b.totalAmount, 0);
  const availPct     = totalRooms ? Math.round(available / totalRooms * 100) : 0;
  const occPct       = totalRooms ? Math.round(occupied / totalRooms * 100) : 0;

  // Stat cards
  setText('stat-total-rooms', totalRooms);
  setText('stat-available', available);
  setText('stat-occupied', occupied);
  setText('stat-customers', customers.length);
  setText('stat-today-bookings', todayBkgs);
  setText('stat-revenue', Utils.formatCurrency(revenue));
  setText('stat-avail-pct', `↑ ${availPct}% available`);
  setText('stat-occ-pct', `↓ ${occPct}% occupied`);

  // Unread messages count loading (API with localStorage fallback)
  const unreadMsgEl = document.getElementById('stat-unread-messages');
  if (unreadMsgEl) {
    fetch('http://localhost:8080/api/messages/unread-count')
      .then(res => res.json())
      .then(data => {
        unreadMsgEl.textContent = data.count;
        document.getElementById('stat-unread-desc').textContent = data.count > 0 ? `↑ ${data.count} new message${data.count > 1 ? 's' : ''}` : 'No unread messages';
      })
      .catch(() => {
        const localMsgs = Store.get('messages') || [];
        const unreadCount = localMsgs.filter(m => m.status === 'Unread').length;
        unreadMsgEl.textContent = unreadCount;
        document.getElementById('stat-unread-desc').textContent = unreadCount > 0 ? `↑ ${unreadCount} new message${unreadCount > 1 ? 's' : ''}` : 'No unread messages';
      });
  }

  // Donut
  animateDonut(occPct, occupied, available);

  // Monthly chart
  renderChart(bookings);

  // Recent bookings
  renderRecentBookings(bookings.slice(-5).reverse());

  // Room types
  renderRoomTypes(rooms);

  // Activity
  renderActivity(bookings);
}

function setText(id, val) {
  const el = document.getElementById(id);
  if (el) el.textContent = val;
}

function animateDonut(pct, occupied, available) {
  const circum = 2 * Math.PI * 55; // ~345.6
  const occDash = (pct / 100) * circum;
  const availDash = ((100 - pct) / 100) * circum;

  document.getElementById('donut-pct').textContent = pct + '%';
  document.getElementById('legend-occ').textContent = occupied;
  document.getElementById('legend-avail').textContent = available;

  setTimeout(() => {
    const occArc   = document.getElementById('donut-occupied-arc');
    const availArc = document.getElementById('donut-available-arc');
    if (occArc) occArc.style.strokeDasharray = `${occDash} ${circum}`;
    if (availArc) {
      availArc.style.strokeDasharray = `${availDash} ${circum}`;
      availArc.style.strokeDashoffset = `-${occDash}`;
    }
  }, 300);
}

function renderChart(bookings) {
  const months = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  const counts = Array(12).fill(0);
  bookings.forEach(b => {
    const m = new Date(b.checkIn).getMonth();
    if (!isNaN(m)) counts[m]++;
  });
  const max = Math.max(...counts, 1);
  const container = document.getElementById('chart-bars');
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
    setTimeout(() => { wrap.querySelector('.chart-bar').style.height = pct + '%'; }, 100 + i * 50);
  });
}

function renderRecentBookings(bookings) {
  const tbody = document.getElementById('recent-bookings-body');
  if (!tbody) return;

  if (!bookings.length) {
    tbody.innerHTML = `<tr><td colspan="5"><div class="empty-state"><div class="empty-icon">📭</div><h3>No bookings yet</h3></div></td></tr>`;
    return;
  }

  const statusColor = { 'Booked': 'info', 'Checked-In': 'success', 'Checked-Out': 'warning' };
  tbody.innerHTML = bookings.map(b => `
    <tr>
      <td><strong>#${b.id}</strong></td>
      <td>${b.customerName}</td>
      <td>🛏️ ${b.roomNumber}</td>
      <td>${Utils.formatDate(b.checkIn)}</td>
      <td><span class="badge badge-${statusColor[b.status] || 'primary'}">${b.status}</span></td>
    </tr>
  `).join('');
}

function renderRoomTypes(rooms) {
  const container = document.getElementById('room-types-list');
  if (!container) return;

  const types = {};
  rooms.forEach(r => { types[r.type] = (types[r.type] || 0) + 1; });

  const icons = { 'Single Room': '🛏️', 'Double Room': '🛏️🛏️', 'Deluxe Room': '✨', 'Suite Room': '👑' };
  const colors = { 'Single Room': '#1565C0', 'Double Room': '#2E7D32', 'Deluxe Room': '#F57F17', 'Suite Room': '#7B1FA2' };

  container.innerHTML = Object.entries(types).map(([type, count]) => {
    const pct = Math.round((count / rooms.length) * 100);
    return `
      <div style="margin-bottom:.9rem;">
        <div style="display:flex;justify-content:space-between;font-size:.82rem;font-weight:600;color:var(--text-secondary);margin-bottom:.3rem;">
          <span>${icons[type] || '🏠'} ${type}</span>
          <span style="color:var(--text-primary)">${count} rooms</span>
        </div>
        <div style="height:8px;background:var(--border-light);border-radius:50px;overflow:hidden;">
          <div style="height:100%;background:${colors[type] || 'var(--primary)'};border-radius:50px;width:0%;transition:width .8s ease;" data-w="${pct}%"></div>
        </div>
      </div>`;
  }).join('');

  setTimeout(() => {
    container.querySelectorAll('[data-w]').forEach(el => { el.style.width = el.dataset.w; });
  }, 200);
}

function renderActivity(bookings) {
  const container = document.getElementById('activity-list');
  if (!container) return;

  const activities = bookings.slice(-4).reverse().map(b => ({
    icon: b.status === 'Checked-In' ? '✅' : b.status === 'Checked-Out' ? '🔑' : '📅',
    text: `<strong>${b.customerName}</strong> — ${b.status}`,
    room: `Room ${b.roomNumber}`,
    time: Utils.formatDate(b.checkIn)
  }));

  container.innerHTML = activities.map(a => `
    <div class="activity-item">
      <div class="activity-avatar">${a.icon}</div>
      <div>
        <div class="activity-text">${a.text}</div>
        <div class="activity-time">🛏️ ${a.room} · ${a.time}</div>
      </div>
    </div>
  `).join('');
}
