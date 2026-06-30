/* =====================================================
   customer_dashboard.js — Customer Portal Logic
   ===================================================== */

const MSG_API = `${API_BASE}/messages`;
const TAX_RATE = 0.18;          // 18% GST
let currentPayMethod = 'Card';

document.addEventListener('DOMContentLoaded', () => {
  Auth.requireAuth();
  
  const user = Auth.getUser();
  if (user) {
    document.getElementById('user-display-name').textContent = user.name;
    document.getElementById('cust-welcome-name').textContent = user.name;
    
    // Set first initial to avatar
    document.querySelectorAll('[data-user-initial]').forEach(el => {
      el.textContent = user.name.charAt(0).toUpperCase();
    });
  }

  // Set default dates in Booking Tab
  const tomorrow = new Date(); tomorrow.setDate(tomorrow.getDate() + 1);
  document.getElementById('cbkg-checkin').value = Utils.today();
  document.getElementById('cbkg-checkout').value = tomorrow.toISOString().split('T')[0];

  loadCustomerDashboard();
});

// ─── Tab Switcher ──────────────────────────────────────
function switchTab(tabId, navItem) {
  // Update nav highlight
  document.querySelectorAll('.sidebar-nav .nav-item').forEach(el => el.classList.remove('active'));
  if (navItem) navItem.classList.add('active');

  // Update Section Title & Breadcrumb
  const capitalized = tabId.charAt(0).toUpperCase() + tabId.slice(1);
  document.getElementById('topbar-section-title').textContent = capitalized === 'Book' ? 'Book a Room' : capitalized;
  document.getElementById('breadcrumb-section').textContent = capitalized === 'Book' ? 'Book Room' : capitalized;

  // Toggle visible sections
  document.querySelectorAll('.cust-tab-content').forEach(el => el.classList.remove('active'));
  document.getElementById(`tab-${tabId}`).classList.add('active');

  // Reload data for target tab
  if (tabId === 'overview') loadCustomerDashboard();
  if (tabId === 'book') onBookingInputsChange();
  if (tabId === 'bookings') loadBookingsTab();
  if (tabId === 'bills') loadBillsTab();
  if (tabId === 'support') loadSupportTab();
}

function triggerBookingTab() {
  const btn = document.querySelector('.sidebar-nav .nav-item[onclick*="book"]');
  switchTab('book', btn);
}

// ─── Data Helpers ─────────────────────────────────────
function getCustomerBookings() {
  const bookings = Store.get('bookings') || [];
  // For demo, we filter bookings where customerId matches logged in customer ID
  // Or customerName matches logged in customer name (to support fallback mapping)
  const user = Auth.getUser();
  return bookings.filter(b => b.customerId === user.id || b.customerName === user.name);
}

function getCustomerBills(custBookings) {
  const bills = Store.get('bills') || [];
  const bkgIds = custBookings.map(b => b.id);
  return bills.filter(b => bkgIds.includes(b.bookingId));
}

// ─── Load Tab: Overview ──────────────────────────────
function loadCustomerDashboard() {
  const myBkgs = getCustomerBookings();
  const myBills = getCustomerBills(myBkgs);

  // Load stats
  document.getElementById('st-cust-bookings').textContent = myBkgs.length;
  
  // Calculate active room
  const activeStay = myBkgs.find(b => b.status === 'Checked-In');
  document.getElementById('st-cust-active-room').textContent = activeStay ? activeStay.roomNumber : 'None';

  // Calculate pending balance
  const balance = myBills.filter(b => b.paymentStatus === 'Pending' || b.paymentStatus === 'Partial')
                         .reduce((sum, b) => sum + b.totalAmount, 0);
  document.getElementById('st-cust-balance').textContent = Utils.formatCurrency(balance);

  // Load unread/active support count
  fetch(MSG_API)
    .then(res => res.json())
    .then(data => {
      const myMsgs = data.filter(m => m.guestEmail === Auth.getUser().username || m.guestName === Auth.getUser().name);
      document.getElementById('st-cust-messages').textContent = myMsgs.length;
      renderSupportOverview(myMsgs);
    })
    .catch(() => {
      const localMsgs = Store.get('messages') || [];
      const myMsgs = localMsgs.filter(m => m.guestName === Auth.getUser().name);
      document.getElementById('st-cust-messages').textContent = myMsgs.length;
      renderSupportOverview(myMsgs);
    });

  // Render current stay card
  const stayCard = document.getElementById('current-stay-card');
  if (activeStay) {
    stayCard.innerHTML = `
      <div style="background:var(--border-light); border-radius:var(--radius-md); padding:1.25rem;">
        <div style="display:flex; justify-content:space-between; margin-bottom:.75rem;">
          <span style="font-size:1.1rem; font-weight:700; color:var(--text-primary);">🛏️ Room ${activeStay.roomNumber}</span>
          <span class="badge badge-success">${activeStay.status}</span>
        </div>
        <div style="font-size:.85rem; color:var(--text-secondary); line-height:1.7;">
          <strong>Type:</strong> ${activeStay.roomType}<br/>
          <strong>Stay duration:</strong> ${Utils.formatDate(activeStay.checkIn)} to ${Utils.formatDate(activeStay.checkOut)} (${activeStay.totalDays} days)<br/>
        </div>
        <a href="#" onclick="switchTab('bills')" class="btn btn-secondary btn-sm mt-2" style="width:100%; text-align:center; justify-content:center;">🧾 View Bills & Invoice</a>
      </div>`;
  } else {
    stayCard.innerHTML = `
      <div class="empty-state">
        <div class="empty-icon">🛏️</div>
        <h3>No active stay</h3>
        <p>You don't have an active stay today. Book a room to check-in!</p>
      </div>`;
  }
}

function renderSupportOverview(messages) {
  const summaryDiv = document.getElementById('support-status-summary');
  if (!messages.length) {
    summaryDiv.innerHTML = `<div class="empty-state"><p>No support queries submitted.</p></div>`;
    return;
  }
  const latest = messages[0];
  summaryDiv.innerHTML = `
    <div style="background:var(--border-light); border-radius:var(--radius-md); padding:1rem; font-size:.85rem;">
      <div style="font-weight:700; color:var(--text-primary); margin-bottom:.5rem;">Latest Query:</div>
      <div style="margin-bottom:.4rem;">📌 ${latest.subject}</div>
      <div style="margin-bottom:.4rem;">
        Status: <span class="badge badge-${latest.status === 'Resolved' ? 'success' : latest.status === 'Read' ? 'info' : 'warning'}">${latest.status}</span>
      </div>
      ${latest.staffReply ? `<div style="background:#E8F5E9; padding:.5rem; border-radius:4px; font-size:.8rem; margin-top:.4rem;"><strong>Reply:</strong> ${latest.staffReply}</div>` : ''}
      <a href="#" onclick="switchTab('support')" class="btn btn-secondary btn-sm mt-2" style="width:100%; text-align:center; justify-content:center;">✉️ Help Desk Inbox</a>
    </div>`;
}

// ─── Tab: Book Room ──────────────────────────────────
let selectedRoomId = null;
let cachedAvailableRooms = [];  // Store fetched rooms for re-use

function onBookingInputsChange() {
  const checkIn = document.getElementById('cbkg-checkin').value;
  const checkOut = document.getElementById('cbkg-checkout').value;
  const listContainer = document.getElementById('cbkg-rooms-list');
  const calcBox = document.getElementById('cbkg-calc-preview');
  const submitBtn = document.getElementById('cbkg-submit-btn');

  // Validate dates
  if (!checkIn || !checkOut) return;
  if (checkOut <= checkIn) {
    listContainer.innerHTML = `<div style="padding:1.5rem; text-align:center; color:var(--danger);">Check-out date must be after check-in date.</div>`;
    calcBox.classList.add('hidden');
    submitBtn.disabled = true;
    return;
  }

  listContainer.innerHTML = `<div style="padding:1.5rem; text-align:center; color:var(--text-secondary);">⏳ Loading available rooms...</div>`;

  // Fetch rooms from API first, fall back to localStorage
  fetch(`${API_BASE}/rooms`)
    .then(res => res.json())
    .then(rooms => {
      // Map Java fields (roomNumber, roomType) to Frontend fields (number, type)
      const mappedRooms = rooms.map(r => ({
        id: r.id,
        number: r.roomNumber || r.number || '',
        type: r.roomType || r.type || '',
        price: r.price,
        floor: r.floor || 1,
        status: r.status,
        description: r.description || ''
      }));
      // Sync to localStorage so other pages stay in sync
      Store.set('rooms', mappedRooms);
      renderAvailableRooms(mappedRooms, calcBox, submitBtn, listContainer);
    })
    .catch(() => {
      // Offline fallback
      const rooms = Store.get('rooms') || [];
      renderAvailableRooms(rooms, calcBox, submitBtn, listContainer);
    });
}

function renderAvailableRooms(rooms, calcBox, submitBtn, listContainer) {
  const availableRooms = rooms.filter(r => r.status === 'Available');
  cachedAvailableRooms = availableRooms;

  if (!availableRooms.length) {
    listContainer.innerHTML = `<div style="padding:1.5rem; text-align:center; color:var(--text-secondary);">No rooms are available for the selected dates. Please contact administrator.</div>`;
    if (calcBox) calcBox.classList.add('hidden');
    if (submitBtn) submitBtn.disabled = true;
    return;
  }

  // Populate room selection cards
  listContainer.innerHTML = availableRooms.map(r => `
    <div class="room-choice-card ${selectedRoomId === r.id ? 'selected' : ''}" id="room-card-${r.id}" onclick="selectRoomForBooking(${r.id}, ${r.price})">
      <div class="room-choice-icon">${r.type.includes('Single') ? '🛏️' : r.type.includes('Double') ? '🛏️🛏️' : r.type.includes('Deluxe') ? '✨' : '👑'}</div>
      <div class="room-choice-details">
        <div class="room-choice-number">Room ${r.number}</div>
        <div class="room-choice-type">${r.type} — Floor ${r.floor}</div>
      </div>
      <div class="room-choice-price">₹${r.price}<span>/night</span></div>
    </div>
  `).join('');

  // If a room was previously selected and still available, keep highlight + show price
  if (selectedRoomId) {
    const sel = availableRooms.find(r => r.id === selectedRoomId);
    if (sel) {
      const card = document.getElementById(`room-card-${selectedRoomId}`);
      if (card) card.classList.add('selected');
      updatePriceCalculation(sel.price);
    } else {
      selectedRoomId = null;
      if (calcBox) calcBox.classList.add('hidden');
      if (submitBtn) submitBtn.disabled = true;
    }
  }
}

function selectRoomForBooking(id, price) {
  selectedRoomId = id;

  // Highlight selected card (works safely with onclick attribute pattern)
  document.querySelectorAll('.room-choice-card').forEach(el => el.classList.remove('selected'));
  const card = document.getElementById(`room-card-${id}`);
  if (card) card.classList.add('selected');

  updatePriceCalculation(price);
}

function updatePriceCalculation(pricePerNight) {
  const checkIn = document.getElementById('cbkg-checkin').value;
  const checkOut = document.getElementById('cbkg-checkout').value;
  const calcBox = document.getElementById('cbkg-calc-preview');
  const submitBtn = document.getElementById('cbkg-submit-btn');

  const nights = Utils.daysBetween(checkIn, checkOut);
  const base = pricePerNight * nights;
  const tax = base * TAX_RATE;
  const total = base + tax;

  document.getElementById('cbkg-calc-breakdown').innerHTML = `
    <strong>Base Price:</strong> ${nights} nights x ${Utils.formatCurrency(pricePerNight)} = ${Utils.formatCurrency(base)}<br/>
    <strong>Tax (18% GST):</strong> ${Utils.formatCurrency(tax)}`;
  
  document.getElementById('cbkg-calc-total').textContent = `Total: ${Utils.formatCurrency(total)}`;
  calcBox.classList.remove('hidden');
  submitBtn.disabled = false;
}

function submitCustBooking(e) {
  e.preventDefault();
  const checkIn = document.getElementById('cbkg-checkin').value;
  const checkOut = document.getElementById('cbkg-checkout').value;

  if (!checkIn || !checkOut) {
    Toast.error('Please select check-in and check-out dates.');
    return;
  }
  if (checkOut <= checkIn) {
    Toast.error('Check-out date must be after check-in date.');
    return;
  }
  if (!selectedRoomId) {
    Toast.error('Please select a room first.');
    return;
  }

  // Use cached rooms from the last API fetch, fall back to localStorage
  let rooms = cachedAvailableRooms.length ? cachedAvailableRooms : (Store.get('rooms') || []);
  const room = rooms.find(r => r.id === selectedRoomId);
  if (!room) {
    Toast.error('Selected room not found. Please refresh and try again.');
    return;
  }
  const user = Auth.getUser();

  const totalDays = Utils.daysBetween(checkIn, checkOut);
  const amount = room.price * totalDays;
  const tax = amount * TAX_RATE;
  const total = amount + tax;

  const bookings = Store.get('bookings') || [];
  const bills = Store.get('bills') || [];

  const bookingId = Store.nextId('booking');
  const billId = Store.nextId('bill');

  // Add booking
  const newBooking = {
    id: bookingId,
    customerId: user.id,
    roomId: room.id,
    customerName: user.name,
    roomNumber: room.number,
    roomType: room.type,
    checkIn,
    checkOut,
    totalDays,
    status: 'Booked',
    extraCharges: 0,
    billId
  };

  // Add corresponding bill
  const newBill = {
    id: billId,
    bookingId,
    amount,
    extraCharges: 0,
    tax: Math.round(tax),
    totalAmount: Math.round(total),
    paymentStatus: 'Pending',
    paymentMethod: ''
  };

  bookings.push(newBooking);
  bills.push(newBill);

  Store.set('bookings', bookings);
  Store.set('bills', bills);

  // Sync to database via API
  fetch(`${API_BASE}/bookings`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      customer: { id: user.id },
      room: { id: room.id },
      checkIn,
      checkOut,
      totalDays,
      status: 'Booked'
    })
  }).catch(() => {});

  Toast.success(`Room booked successfully! Booking ID: #${bookingId} 🎉`);
  resetBookingTab();
  switchTab('bookings', document.querySelector('.sidebar-nav .nav-item[onclick*="bookings"]'));
}

function resetBookingTab() {
  selectedRoomId = null;
  document.getElementById('cbkg-rooms-list').innerHTML = `<div style="padding: 1.5rem; text-align: center; color: var(--text-secondary);">Enter dates to check room availability.</div>`;
  document.getElementById('cbkg-calc-preview').classList.add('hidden');
  document.getElementById('cbkg-submit-btn').disabled = true;
  document.getElementById('cbkg-checkin').value = Utils.today();
  const tomorrow = new Date(); tomorrow.setDate(tomorrow.getDate() + 1);
  document.getElementById('cbkg-checkout').value = tomorrow.toISOString().split('T')[0];
}

// ─── Tab: Bookings ───────────────────────────────────
function loadBookingsTab() {
  const tbody = document.getElementById('cust-bookings-tbody');
  const myBkgs = getCustomerBookings();

  if (!myBkgs.length) {
    tbody.innerHTML = `<tr><td colspan="8"><div class="empty-state"><div class="empty-icon">📭</div><h3>No bookings found</h3><p>Use the "Book a Room" tab to make a booking.</p></div></td></tr>`;
    return;
  }

  const statusBadge = { 'Booked': 'info', 'Checked-In': 'success', 'Checked-Out': 'warning' };

  tbody.innerHTML = myBkgs.map(b => `
    <tr>
      <td><strong style="color:var(--primary);">#${b.id}</strong></td>
      <td>🛏️ <strong>Room ${b.roomNumber}</strong></td>
      <td>${b.roomType}</td>
      <td>${Utils.formatDate(b.checkIn)}</td>
      <td>${Utils.formatDate(b.checkOut)}</td>
      <td>${b.totalDays} night${b.totalDays > 1 ? 's' : ''}</td>
      <td><span class="badge badge-${statusBadge[b.status] || 'primary'}">${b.status}</span></td>
      <td>
        <a href="#" onclick="triggerBillingForBkg(${b.id})" class="btn btn-sm btn-secondary">🧾 View Bill</a>
      </td>
    </tr>
  `).join('');
}

function triggerBillingForBkg(bookingId) {
  switchTab('bills', document.querySelector('.sidebar-nav .nav-item[onclick*="bills"]'));
  // Filter or highlight the bill
}

// ─── Tab: Bills ──────────────────────────────────────
function loadBillsTab() {
  const tbody = document.getElementById('cust-bills-tbody');
  const myBkgs = getCustomerBookings();
  const myBills = getCustomerBills(myBkgs);

  if (!myBills.length) {
    tbody.innerHTML = `<tr><td colspan="8"><div class="empty-state"><div class="empty-icon">🧾</div><h3>No invoices found</h3></div></td></tr>`;
    return;
  }

  tbody.innerHTML = myBills.map(b => `
    <tr>
      <td><strong>#${b.id}</strong></td>
      <td>#${b.bookingId}</td>
      <td>${Utils.formatCurrency(b.amount)}</td>
      <td>${Utils.formatCurrency(b.tax)}</td>
      <td>${Utils.formatCurrency(b.extraCharges || 0)}</td>
      <td><strong>${Utils.formatCurrency(b.totalAmount)}</strong></td>
      <td><span class="payment-badge ${b.paymentStatus}">${b.paymentStatus}</span></td>
      <td>
        ${b.paymentStatus !== 'Paid' ? `
          <button class="pay-btn-inline" onclick="openPaymentModal(${b.id}, ${b.totalAmount})">💳 Pay Now</button>
        ` : '✅ Paid'}
      </td>
    </tr>
  `).join('');
}

function openPaymentModal(billId, amount) {
  document.getElementById('pay-bill-id').value = billId;
  document.getElementById('pay-display-id').textContent = billId;
  document.getElementById('pay-display-amount').textContent = Utils.formatCurrency(amount);
  
  // Set default method to Card
  selectPayMethod('Card', document.querySelector('.payment-method'));
  Modal.open('pay-modal');
}

function selectPayMethod(method, el) {
  currentPayMethod = method;
  document.querySelectorAll('.payment-method').forEach(item => item.classList.remove('selected'));
  el.classList.add('selected');

  document.getElementById('card-fields').classList.toggle('hidden', method !== 'Card');
  document.getElementById('upi-fields').classList.toggle('hidden', method !== 'UPI');
  document.getElementById('cash-fields').classList.toggle('hidden', method !== 'Cash');
}

function processSimulatedPayment() {
  const billId = parseInt(document.getElementById('pay-bill-id').value);
  const bills = Store.get('bills') || [];
  
  const idx = bills.findIndex(b => b.id === billId);
  if (idx !== -1) {
    bills[idx].paymentStatus = 'Paid';
    bills[idx].paymentMethod = currentPayMethod;
    Store.set('bills', bills);
    
    // Send to backend via REST API if running
    fetch(`${API_BASE}/bills/${billId}/pay`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ paymentMethod: currentPayMethod })
    }).catch(() => {});
  }

  Modal.close('pay-modal');
  Toast.success('Payment completed successfully! Thank you. 😊');
  loadBillsTab();
}

// ─── Tab: Help & Support ─────────────────────────────
function loadSupportTab() {
  const container = document.getElementById('cust-support-list');
  const user = Auth.getUser();

  fetch(MSG_API)
    .then(res => res.json())
    .then(data => {
      const myMsgs = data.filter(m => m.guestEmail === user.username || m.guestName === user.name);
      renderSupportMessagesList(myMsgs);
    })
    .catch(() => {
      // Local fallback
      const local = Store.get('messages') || [];
      const myMsgs = local.filter(m => m.guestName === user.name);
      renderSupportMessagesList(myMsgs);
    });
}

function renderSupportMessagesList(messages) {
  const container = document.getElementById('cust-support-list');
  if (!messages.length) {
    container.innerHTML = `
      <div class="empty-state">
        <div class="empty-icon">✉️</div>
        <h3>No support queries</h3>
        <p>Submit a query on the left to ask support from Admin desk.</p>
      </div>`;
    return;
  }

  container.innerHTML = messages.map(m => `
    <div class="support-card">
      <div class="support-meta">
        <span class="badge badge-primary">${m.type}</span>
        <span>${new Date(m.createdAt).toLocaleDateString('en-IN', {day:'numeric', month:'short'})}</span>
      </div>
      <div class="support-subject">${m.subject}</div>
      <div class="support-body">${m.message}</div>
      ${m.staffReply ? `
        <div class="support-reply">
          <div class="support-reply-label">Admin Reply — ${new Date(m.repliedAt).toLocaleDateString('en-IN', {day:'numeric', month:'short'})}</div>
          <div>${m.staffReply}</div>
        </div>
      ` : `
        <div style="margin-top: .75rem; text-align: right;">
          <span style="font-size: .75rem; font-style: italic; color: var(--warning);">⏳ Awaiting Admin response</span>
        </div>
      `}
    </div>
  `).join('');
}

function submitCustSupport(e) {
  e.preventDefault();
  const type = document.getElementById('cs-type').value;
  const subject = document.getElementById('cs-subject').value.trim();
  const message = document.getElementById('cs-message').value.trim();
  const user = Auth.getUser();

  const payload = {
    guestName: user.name,
    guestEmail: user.username,
    type,
    subject,
    message
  };

  fetch(MSG_API, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  })
  .then(res => {
    if (res.ok) {
      Toast.success('Query submitted to Admin! 🚀');
      document.getElementById('cust-support-form').reset();
      loadSupportTab();
    }
  })
  .catch(() => {
    // Local fallback save
    const messages = Store.get('messages') || [];
    messages.unshift({
      ...payload,
      id: Date.now(),
      status: 'Unread',
      createdAt: new Date().toISOString()
    });
    Store.set('messages', messages);
    Toast.success('Query submitted (offline demo mode)! 🚀');
    document.getElementById('cust-support-form').reset();
    loadSupportTab();
  });
}
