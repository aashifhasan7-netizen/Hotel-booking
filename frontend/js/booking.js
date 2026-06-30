/* =====================================================
   booking.js — Booking Management Logic
   ===================================================== */

let allBookings = [];
let filteredBookings = [];
const TAX_RATE = 0.18;

document.addEventListener('DOMContentLoaded', () => {
  Auth.requireAuth();
  loadBookings();
  populateSelects();
  // Set default check-in to today
  document.getElementById('bkg-checkin').value = Utils.today();
  const tomorrow = new Date(); tomorrow.setDate(tomorrow.getDate() + 1);
  document.getElementById('bkg-checkout').value = tomorrow.toISOString().split('T')[0];
  calcDays();
});

function loadBookings() {
  allBookings = Store.get('bookings') || [];
  filteredBookings = [...allBookings].reverse();

  const ci  = allBookings.filter(b => b.status === 'Checked-In').length;
  const bo  = allBookings.filter(b => b.status === 'Booked').length;
  const co  = allBookings.filter(b => b.status === 'Checked-Out').length;

  document.getElementById('b-total').textContent      = allBookings.length;
  document.getElementById('b-checkedin').textContent  = ci;
  document.getElementById('b-booked').textContent     = bo;
  document.getElementById('b-checkedout').textContent = co;

  renderBookings(filteredBookings);
}

function populateSelects() {
  const customers = Store.get('customers') || [];
  const rooms     = Store.get('rooms')     || [];

  // Customer dropdown
  const custSel = document.getElementById('bkg-customer');
  // Remove all options except the first placeholder
  while (custSel.options.length > 1) custSel.remove(1);
  customers.forEach(c => {
    const opt = document.createElement('option');
    opt.value = c.id;
    opt.textContent = `${c.name} (${c.phone})`;
    custSel.appendChild(opt);
  });

  // Room dropdown
  const roomSel = document.getElementById('bkg-room');
  while (roomSel.options.length > 1) roomSel.remove(1);
  rooms.forEach(r => {
    const opt = document.createElement('option');
    opt.value = r.id;
    opt.textContent = `Room ${r.number} — ${r.type} (${Utils.formatCurrency(r.price)}/night) [${r.status}]`;
    if (r.status === 'Occupied') {
      opt.style.color = '#aaa';
      opt.style.fontStyle = 'italic';
    }
    roomSel.appendChild(opt);
  });
}

function renderBookings(bookings) {
  const tbody = document.getElementById('bkg-table-body');
  document.getElementById('bkg-count').textContent = bookings.length;
  document.getElementById('bkg-info').textContent = `Showing ${bookings.length} of ${allBookings.length} bookings`;

  if (!bookings.length) {
    tbody.innerHTML = `<tr><td colspan="9"><div class="empty-state"><div class="empty-icon">📭</div><h3>No bookings found</h3><p>Create a new booking to get started.</p></div></td></tr>`;
    return;
  }

  const statusBadge = { 'Booked': 'info', 'Checked-In': 'success', 'Checked-Out': 'warning' };

  tbody.innerHTML = bookings.map(b => `
    <tr>
      <td><strong style="color:var(--primary);">#${b.id}</strong></td>
      <td>
        <div style="display:flex;align-items:center;gap:.5rem;">
          <div style="width:28px;height:28px;border-radius:50%;background:linear-gradient(135deg,var(--primary),var(--accent));display:grid;place-items:center;font-size:.75rem;font-weight:700;color:#fff;">${b.customerName.charAt(0)}</div>
          ${b.customerName}
        </div>
      </td>
      <td>🛏️ <strong>${b.roomNumber}</strong></td>
      <td>${b.roomType}</td>
      <td>${Utils.formatDate(b.checkIn)}</td>
      <td>${Utils.formatDate(b.checkOut)}</td>
      <td><strong>${b.totalDays}</strong> day${b.totalDays > 1 ? 's' : ''}</td>
      <td><span class="badge badge-${statusBadge[b.status] || 'primary'}">${b.status}</span></td>
      <td>
        <div style="display:flex;gap:.3rem;flex-wrap:wrap;">
          ${b.status === 'Booked' ? `
            <button class="btn btn-sm btn-primary" onclick="editBooking(${b.id})" title="Edit Booking">✏️ Edit</button>
            <button class="btn btn-sm btn-success" onclick="checkIn(${b.id})" title="Check-In">✅ Check-In</button>` : ''}
          ${b.status === 'Checked-In' ? `<button class="btn btn-sm btn-warning" onclick="showCheckout(${b.id})" title="Check-Out">🔑 Check-Out</button>` : ''}
          <a href="billing.html?booking=${b.id}" class="btn btn-sm btn-secondary" title="View Bill">🧾 Bill</a>
          ${b.status !== 'Checked-In' ? `<button class="btn btn-sm btn-danger" onclick="cancelBooking(${b.id})" title="Cancel">🗑️</button>` : ''}
        </div>
      </td>
    </tr>
  `).join('');
}

function updateRoomInfo() {
  const roomId  = parseInt(document.getElementById('bkg-room').value);
  const rooms   = Store.get('rooms') || [];
  const room    = rooms.find(r => r.id === roomId);
  const preview = document.getElementById('room-info-preview');

  if (room) {
    document.getElementById('prev-room-type').textContent  = room.type;
    document.getElementById('prev-room-price').textContent = Utils.formatCurrency(room.price);
    const statusEl = document.getElementById('prev-room-status');
    statusEl.textContent = room.status;
    statusEl.className = `badge badge-${room.status === 'Available' ? 'success' : 'danger'}`;
    preview.classList.remove('hidden');
    calcDays();
  } else {
    preview.classList.add('hidden');
  }
}

function updateCustomerInfo() { /* optional: show customer info */ }

function calcDays() {
  const checkIn  = document.getElementById('bkg-checkin').value;
  const checkOut = document.getElementById('bkg-checkout').value;
  const roomId   = parseInt(document.getElementById('bkg-room').value);
  const extra    = parseFloat(document.getElementById('bkg-extra').value) || 0;
  const preview  = document.getElementById('calc-preview');

  if (!checkIn || !checkOut || !roomId) { preview.classList.add('hidden'); return; }

  const rooms = Store.get('rooms') || [];
  const room = rooms.find(r => r.id === roomId);
  if (!room) { preview.classList.add('hidden'); return; }

  const days = Utils.daysBetween(checkIn, checkOut);
  if (days <= 0) { preview.classList.add('hidden'); return; }

  const base  = room.price * days;
  const tax   = (base + extra) * TAX_RATE;
  const total = base + extra + tax;

  document.getElementById('prev-days').textContent  = days;
  document.getElementById('prev-price').textContent = Utils.formatCurrency(room.price);
  document.getElementById('prev-total').textContent = Utils.formatCurrency(total);
  preview.classList.remove('hidden');
}

// ─── Open Modal for NEW booking ───────────────────────
function openBookingModal() {
  document.getElementById('bkg-id').value = '';
  document.getElementById('bkg-modal-title').innerHTML = '📅 New Booking';
  document.getElementById('bkg-save-btn').textContent = '💾 Confirm Booking';
  document.getElementById('booking-form').reset();

  // Re-populate selects in case data changed
  populateSelects();

  document.getElementById('bkg-checkin').value  = Utils.today();
  const tom = new Date(); tom.setDate(tom.getDate() + 1);
  document.getElementById('bkg-checkout').value = tom.toISOString().split('T')[0];
  document.getElementById('bkg-extra').value = '0';
  document.getElementById('bkg-status').value = 'Booked';
  document.getElementById('room-info-preview').classList.add('hidden');
  document.getElementById('calc-preview').classList.add('hidden');
  Modal.open('booking-modal');
}

// ─── Open Modal for EDITING an existing booking ───────
function editBooking(id) {
  const booking = allBookings.find(b => b.id === id);
  if (!booking) return;

  // Re-populate selects fresh
  populateSelects();

  document.getElementById('bkg-id').value            = booking.id;
  document.getElementById('bkg-modal-title').innerHTML = `✏️ Edit Booking #${booking.id}`;
  document.getElementById('bkg-save-btn').textContent  = '💾 Save Changes';

  // Set values — need small delay to let options populate
  setTimeout(() => {
    document.getElementById('bkg-customer').value = booking.customerId;
    document.getElementById('bkg-room').value      = booking.roomId;
    document.getElementById('bkg-checkin').value   = booking.checkIn;
    document.getElementById('bkg-checkout').value  = booking.checkOut;
    document.getElementById('bkg-extra').value     = booking.extraCharges || 0;
    document.getElementById('bkg-status').value    = booking.status;
    updateRoomInfo();
    calcDays();
  }, 50);

  Modal.open('booking-modal');
}

// ─── Save (Create or Update) booking ──────────────────
function saveBooking(e) {
  e.preventDefault();
  const editId     = document.getElementById('bkg-id').value;
  const isEdit     = !!editId;
  const customerId = parseInt(document.getElementById('bkg-customer').value);
  const roomId     = parseInt(document.getElementById('bkg-room').value);
  const checkIn    = document.getElementById('bkg-checkin').value;
  const checkOut   = document.getElementById('bkg-checkout').value;
  const extra      = parseFloat(document.getElementById('bkg-extra').value) || 0;
  const status     = document.getElementById('bkg-status').value;

  if (!customerId || !roomId || !checkIn || !checkOut) {
    Toast.error('Please fill all required fields.'); return;
  }
  if (checkOut <= checkIn) {
    Toast.error('Check-out must be after check-in date.'); return;
  }

  const customers = Store.get('customers') || [];
  const rooms     = Store.get('rooms')     || [];
  const bills     = Store.get('bills')     || [];
  const bookings  = Store.get('bookings')  || [];

  const customer = customers.find(c => c.id === customerId);
  const room     = rooms.find(r => r.id === roomId);
  if (!customer || !room) { Toast.error('Invalid customer or room.'); return; }

  const totalDays = Utils.daysBetween(checkIn, checkOut);
  const amount    = room.price * totalDays;
  const tax       = (amount + extra) * TAX_RATE;
  const total     = amount + extra + tax;

  if (isEdit) {
    // ── UPDATE existing booking ──
    const idx = bookings.findIndex(b => b.id === parseInt(editId));
    if (idx === -1) { Toast.error('Booking not found.'); return; }

    const oldBooking = bookings[idx];

    // If room changed, free old room
    if (oldBooking.roomId !== roomId) {
      const oldRoomIdx = rooms.findIndex(r => r.id === oldBooking.roomId);
      if (oldRoomIdx !== -1) rooms[oldRoomIdx].status = 'Available';
    }

    bookings[idx] = {
      ...oldBooking,
      customerId,
      roomId,
      customerName: customer.name,
      roomNumber:   room.number,
      roomType:     room.type,
      checkIn,
      checkOut,
      totalDays,
      status,
      extraCharges: extra
    };

    // Update corresponding bill
    const billIdx = bills.findIndex(b => b.bookingId === parseInt(editId));
    if (billIdx !== -1) {
      bills[billIdx] = {
        ...bills[billIdx],
        amount,
        extraCharges: extra,
        tax: Math.round(tax),
        totalAmount: Math.round(total)
      };
      Store.set('bills', bills);
    }

    // Update room status based on new booking status
    const newRoomIdx = rooms.findIndex(r => r.id === roomId);
    if (newRoomIdx !== -1) {
      rooms[newRoomIdx].status = status === 'Checked-In' ? 'Occupied' : 'Available';
    }

    Store.set('bookings', bookings);
    Store.set('rooms', rooms);
    Modal.close('booking-modal');
    Toast.success(`Booking #${editId} updated successfully! ✅`);
    loadBookings();

  } else {
    // ── CREATE new booking ──
    if (room.status === 'Occupied') {
      Toast.error('This room is already occupied!'); return;
    }

    const bookingId = Store.nextId('booking');
    const billId    = Store.nextId('bill');

    bookings.push({
      id: bookingId, customerId, roomId,
      customerName: customer.name,
      roomNumber:   room.number,
      roomType:     room.type,
      checkIn, checkOut, totalDays, status,
      extraCharges: extra, billId
    });

    bills.push({
      id: billId, bookingId,
      amount, extraCharges: extra,
      tax: Math.round(tax),
      totalAmount: Math.round(total),
      paymentStatus: 'Pending', paymentMethod: ''
    });

    // Mark room occupied if checking in immediately
    const roomIdx = rooms.findIndex(r => r.id === roomId);
    if (status === 'Checked-In' && roomIdx !== -1) rooms[roomIdx].status = 'Occupied';

    Store.set('bookings', bookings);
    Store.set('bills', bills);
    Store.set('rooms', rooms);
    Modal.close('booking-modal');
    Toast.success(`Booking #${bookingId} created successfully! 🎉`);
    loadBookings();
  }
}

function checkIn(id) {
  const bookings = Store.get('bookings') || [];
  const rooms    = Store.get('rooms')    || [];
  const idx = bookings.findIndex(b => b.id === id);
  if (idx === -1) return;

  bookings[idx].status = 'Checked-In';
  const rIdx = rooms.findIndex(r => r.id === bookings[idx].roomId);
  if (rIdx !== -1) rooms[rIdx].status = 'Occupied';

  Store.set('bookings', bookings);
  Store.set('rooms', rooms);
  Toast.success(`${bookings[idx].customerName} checked in to Room ${bookings[idx].roomNumber}! ✅`);
  loadBookings();
}

function showCheckout(id) {
  const bookings = Store.get('bookings') || [];
  const bills    = Store.get('bills')    || [];
  const booking  = bookings.find(b => b.id === id);
  if (!booking) return;

  const bill = bills.find(b => b.bookingId === id);
  document.getElementById('co-booking-id').textContent = `#${id}`;
  document.getElementById('co-bill-info').innerHTML = bill
    ? `<strong>Bill Summary:</strong><br/>
       Room Charges: ${Utils.formatCurrency(bill.amount)}<br/>
       Extra: ${Utils.formatCurrency(bill.extraCharges || 0)}<br/>
       Tax (18%): ${Utils.formatCurrency(bill.tax)}<br/>
       <strong style="font-size:1.05rem;color:var(--primary);">Total: ${Utils.formatCurrency(bill.totalAmount)}</strong>`
    : '';

  document.getElementById('confirm-checkout-btn').onclick = () => checkOut(id);
  Modal.open('checkout-modal');
}

function checkOut(id) {
  const bookings = Store.get('bookings') || [];
  const rooms    = Store.get('rooms')    || [];
  const idx = bookings.findIndex(b => b.id === id);
  if (idx === -1) return;

  bookings[idx].status = 'Checked-Out';
  const rIdx = rooms.findIndex(r => r.id === bookings[idx].roomId);
  if (rIdx !== -1) rooms[rIdx].status = 'Available';

  Store.set('bookings', bookings);
  Store.set('rooms', rooms);
  Modal.close('checkout-modal');
  Toast.success(`Room ${bookings[idx].roomNumber} checked out successfully! 🔑`);
  loadBookings();
}

function cancelBooking(id) {
  if (!confirm('Cancel this booking? This cannot be undone.')) return;
  const bookings = Store.get('bookings') || [];
  const rooms    = Store.get('rooms')    || [];
  const booking  = bookings.find(b => b.id === id);

  // Free the room if it was occupied by this booking
  if (booking) {
    const rIdx = rooms.findIndex(r => r.id === booking.roomId);
    if (rIdx !== -1 && booking.status === 'Checked-In') {
      rooms[rIdx].status = 'Available';
      Store.set('rooms', rooms);
    }
  }

  Store.set('bookings', bookings.filter(b => b.id !== id));
  Toast.success('Booking cancelled.');
  loadBookings();
}

function filterBookings() {
  const q      = document.getElementById('bkg-search').value.toLowerCase();
  const status = document.getElementById('bkg-filter-status').value;
  filteredBookings = allBookings.filter(b =>
    (!q || b.customerName.toLowerCase().includes(q) || b.roomNumber.includes(q) || String(b.id).includes(q)) &&
    (!status || b.status === status)
  ).reverse();
  renderBookings(filteredBookings);
}

function clearBkgFilters() {
  document.getElementById('bkg-search').value = '';
  document.getElementById('bkg-filter-status').value = '';
  filterBookings();
}

function exportBookings() {
  const headers = ['Booking ID', 'Customer', 'Room', 'Type', 'Check-In', 'Check-Out', 'Days', 'Status'];
  const rows    = filteredBookings.map(b => [b.id, b.customerName, b.roomNumber, b.roomType, b.checkIn, b.checkOut, b.totalDays, b.status]);
  const csv     = [headers, ...rows].map(r => r.join(',')).join('\n');
  const blob    = new Blob([csv], { type: 'text/csv' });
  const url     = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = 'bookings_export.csv'; a.click();
  Toast.success('Bookings exported! 📤');
}
