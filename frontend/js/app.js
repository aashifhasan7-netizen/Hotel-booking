/* ==================================================
   app.js — Core Application Logic
   Hotel Management System
   ================================================== */

// ---- Configuration ----
const API_BASE = 'http://localhost:8080/api';
const APP_NAME = 'Hotel Grand';

// ---- Mock Data (localStorage-based for demo) ----
const DEFAULT_DATA = {
  rooms: [
    { id: 1, number: '101', type: 'Single Room', price: 1200, status: 'Available', floor: 1, description: 'Cozy single room with garden view' },
    { id: 2, number: '102', type: 'Single Room', price: 1200, status: 'Occupied',  floor: 1, description: 'Cozy single room with garden view' },
    { id: 3, number: '201', type: 'Double Room', price: 2200, status: 'Available', floor: 2, description: 'Spacious double room with city view' },
    { id: 4, number: '202', type: 'Double Room', price: 2200, status: 'Occupied',  floor: 2, description: 'Spacious double room with city view' },
    { id: 5, number: '301', type: 'Deluxe Room', price: 3500, status: 'Available', floor: 3, description: 'Premium deluxe room with balcony' },
    { id: 6, number: '302', type: 'Deluxe Room', price: 3500, status: 'Available', floor: 3, description: 'Premium deluxe room with balcony' },
    { id: 7, number: '401', type: 'Suite Room',  price: 6000, status: 'Occupied',  floor: 4, description: 'Luxury suite with panoramic view' },
    { id: 8, number: '402', type: 'Suite Room',  price: 6000, status: 'Available', floor: 4, description: 'Luxury suite with panoramic view' },
  ],
  customers: [
    { id: 1, name: 'Rahul Sharma',   phone: '9876543210', email: 'rahul@email.com',   address: '12 MG Road, Mumbai', idProof: 'AADH1234' },
    { id: 2, name: 'Priya Menon',    phone: '9123456780', email: 'priya@email.com',   address: '45 Park Street, Chennai', idProof: 'PAN5678' },
    { id: 3, name: 'Arjun Verma',    phone: '9988776655', email: 'arjun@email.com',   address: '78 Brigade Road, Bengaluru', idProof: 'AADH4321' },
    { id: 4, name: 'Sneha Pillai',   phone: '9001122334', email: 'sneha@email.com',   address: '22 Anna Salai, Chennai', idProof: 'DL1234' },
    { id: 5, name: 'Vikram Nair',    phone: '9555444333', email: 'vikram@email.com',  address: '7 Connaught Place, Delhi', idProof: 'AADH8765' },
  ],
  bookings: [
    { id: 1001, customerId: 1, roomId: 2, customerName: 'Rahul Sharma',  roomNumber: '102', roomType: 'Single Room', checkIn: '2025-01-15', checkOut: '2025-01-18', totalDays: 3, status: 'Checked-Out', billId: 1 },
    { id: 1002, customerId: 2, roomId: 4, customerName: 'Priya Menon',   roomNumber: '202', roomType: 'Double Room', checkIn: '2026-06-28', checkOut: '2026-07-02', totalDays: 4, status: 'Checked-In',  billId: 2 },
    { id: 1003, customerId: 3, roomId: 7, customerName: 'Arjun Verma',   roomNumber: '401', roomType: 'Suite Room',  checkIn: '2026-06-25', checkOut: '2026-07-01', totalDays: 6, status: 'Checked-In',  billId: 3 },
    { id: 1004, customerId: 4, roomId: 1, customerName: 'Sneha Pillai',  roomNumber: '101', roomType: 'Single Room', checkIn: '2026-06-29', checkOut: '2026-07-01', totalDays: 2, status: 'Booked',      billId: 4 },
    { id: 1005, customerId: 5, roomId: 3, customerName: 'Vikram Nair',   roomNumber: '201', roomType: 'Double Room', checkIn: '2026-06-20', checkOut: '2026-06-25', totalDays: 5, status: 'Checked-Out', billId: 5 },
  ],
  bills: [
    { id: 1, bookingId: 1001, amount: 3600,  extraCharges: 0,   tax: 648,   totalAmount: 4248,  paymentStatus: 'Paid',    paymentMethod: 'Cash' },
    { id: 2, bookingId: 1002, amount: 8800,  extraCharges: 500, tax: 1674,  totalAmount: 10974, paymentStatus: 'Pending', paymentMethod: '' },
    { id: 3, bookingId: 1003, amount: 36000, extraCharges: 1000,tax: 6660,  totalAmount: 43660, paymentStatus: 'Partial', paymentMethod: 'Card' },
    { id: 4, bookingId: 1004, amount: 2400,  extraCharges: 0,   tax: 432,   totalAmount: 2832,  paymentStatus: 'Pending', paymentMethod: '' },
    { id: 5, bookingId: 1005, amount: 11000, extraCharges: 200, tax: 2016,  totalAmount: 13216, paymentStatus: 'Paid',    paymentMethod: 'UPI'  },
  ],
  admins: [
    { id: 1, username: 'admin',    password: 'admin123',    role: 'Admin',    name: 'Admin User' },
    { id: 2, username: 'customer', password: 'customer123', role: 'Customer', name: 'Customer User' },
  ],
  nextIds: { room: 9, customer: 6, booking: 1006, bill: 6 }
};

// ---- Storage Helpers ----
const Store = {
  init() {
    try {
      const storedRooms = localStorage.getItem('hms_rooms');
      if (storedRooms) {
        const rooms = JSON.parse(storedRooms);
        if (rooms.length > 0 && !rooms[0].hasOwnProperty('number') && rooms[0].hasOwnProperty('roomNumber')) {
          localStorage.removeItem('hms_rooms');
        }
      }
    } catch (e) {}

    if (!localStorage.getItem('hms_rooms'))     this.set('rooms',     DEFAULT_DATA.rooms);
    if (!localStorage.getItem('hms_customers')) this.set('customers', DEFAULT_DATA.customers);
    if (!localStorage.getItem('hms_bookings'))  this.set('bookings',  DEFAULT_DATA.bookings);
    if (!localStorage.getItem('hms_bills'))     this.set('bills',     DEFAULT_DATA.bills);
    this.set('admins', DEFAULT_DATA.admins); // Force update to switch Staff -> Customer role
    if (!localStorage.getItem('hms_nextIds'))   this.set('nextIds',   DEFAULT_DATA.nextIds);
  },
  get(key)       { return JSON.parse(localStorage.getItem('hms_' + key) || 'null'); },
  set(key, val)  { localStorage.setItem('hms_' + key, JSON.stringify(val)); },
  nextId(entity) {
    const ids = this.get('nextIds');
    const id = ids[entity];
    ids[entity]++;
    this.set('nextIds', ids);
    return id;
  }
};

// ---- Auth ----
const Auth = {
  login(username, password) {
    const admins = Store.get('admins');
    const user = admins.find(a => a.username === username && a.password === password);
    if (user) {
      sessionStorage.setItem('hms_user', JSON.stringify({ id: user.id, name: user.name, role: user.role, username: user.username }));
      return user;
    }
    return null;
  },
  logout() {
    sessionStorage.removeItem('hms_user');
    window.location.href = 'login.html';
  },
  getUser() {
    const u = sessionStorage.getItem('hms_user');
    return u ? JSON.parse(u) : null;
  },
  requireAuth() {
    if (!this.getUser()) window.location.href = 'login.html';
  }
};

// ---- Toast Notifications ----
const Toast = {
  container: null,
  init() {
    this.container = document.getElementById('toast-container');
    if (!this.container) {
      this.container = document.createElement('div');
      this.container.id = 'toast-container';
      this.container.className = 'toast-container';
      document.body.appendChild(this.container);
    }
  },
  show(message, type = 'info', duration = 3500) {
    this.init();
    const icons = { success: '✅', error: '❌', info: 'ℹ️', warning: '⚠️' };
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.innerHTML = `<span>${icons[type]}</span><span>${message}</span>`;
    this.container.appendChild(toast);
    setTimeout(() => { toast.style.opacity = '0'; toast.style.transform = 'translateX(100%)'; setTimeout(() => toast.remove(), 300); }, duration);
  },
  success(msg) { this.show(msg, 'success'); },
  error(msg)   { this.show(msg, 'error'); },
  info(msg)    { this.show(msg, 'info'); },
  warning(msg) { this.show(msg, 'warning'); }
};

// ---- Modal Manager ----
const Modal = {
  open(id)  { document.getElementById(id)?.classList.add('active'); },
  close(id) { document.getElementById(id)?.classList.remove('active'); },
  closeAll() { document.querySelectorAll('.modal-overlay.active').forEach(m => m.classList.remove('active')); }
};

// ---- Utilities ----
const Utils = {
  formatCurrency(amount) {
    return '₹' + Number(amount).toLocaleString('en-IN', { minimumFractionDigits: 2 });
  },
  formatDate(dateStr) {
    if (!dateStr) return '—';
    const d = new Date(dateStr);
    return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
  },
  today() {
    return new Date().toISOString().split('T')[0];
  },
  daysBetween(d1, d2) {
    const a = new Date(d1), b = new Date(d2);
    return Math.max(1, Math.ceil((b - a) / (1000 * 60 * 60 * 24)));
  },
  genId(prefix) {
    return prefix + '-' + Date.now().toString(36).toUpperCase();
  },
  debounce(fn, delay) {
    let t;
    return (...args) => { clearTimeout(t); t = setTimeout(() => fn(...args), delay); };
  },
  highlightText(text, query) {
    if (!query) return text;
    const re = new RegExp(`(${query})`, 'gi');
    return String(text).replace(re, '<mark style="background:#FFF9C4;border-radius:2px;padding:0 2px;">$1</mark>');
  }
};

// ---- Sidebar Toggle ----
function initSidebar() {
  const toggle = document.getElementById('sidebar-toggle');
  const sidebar = document.querySelector('.sidebar');
  if (toggle && sidebar) {
    toggle.addEventListener('click', () => sidebar.classList.toggle('open'));
    document.addEventListener('click', e => {
      if (window.innerWidth <= 768 && sidebar.classList.contains('open') &&
          !sidebar.contains(e.target) && !toggle.contains(e.target)) {
        sidebar.classList.remove('open');
      }
    });
  }
}

// ---- Populate User Info ----
function populateUserInfo() {
  const user = Auth.getUser();
  if (!user) return;
  document.querySelectorAll('[data-user-name]').forEach(el => el.textContent = user.name);
  document.querySelectorAll('[data-user-role]').forEach(el => el.textContent = user.role);
  document.querySelectorAll('[data-user-initial]').forEach(el => el.textContent = user.name.charAt(0));
}

// ---- Active nav ----
function setActiveNav() {
  const page = window.location.pathname.split('/').pop();
  document.querySelectorAll('.nav-item[href]').forEach(link => {
    link.classList.toggle('active', link.getAttribute('href') === page);
  });
}

// ---- DateTime in topbar ----
function initClock() {
  const el = document.getElementById('topbar-date');
  if (!el) return;
  const update = () => {
    el.textContent = new Date().toLocaleString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
  };
  update();
  setInterval(update, 60000);
}

// ---- Close modal on overlay click ----
document.addEventListener('click', e => {
  if (e.target.classList.contains('modal-overlay')) Modal.closeAll();
});

// ---- Escape key closes modal ----
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') Modal.closeAll();
});

// ---- Init ----
document.addEventListener('DOMContentLoaded', () => {
  Store.init();
  populateUserInfo();
  setActiveNav();
  initSidebar();
  initClock();
});
