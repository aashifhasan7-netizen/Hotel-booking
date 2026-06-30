/* =====================================================
   customers.js — Customer Management Logic
   ===================================================== */

let allCustomers = [];
let filteredCustomers = [];
let editingCustId = null;

document.addEventListener('DOMContentLoaded', () => {
  Auth.requireAuth();
  loadCustomers();
});

function loadCustomers() {
  allCustomers = Store.get('customers') || [];
  const bookings = Store.get('bookings') || [];
  filteredCustomers = [...allCustomers];

  const active = bookings.filter(b => b.status === 'Checked-In').map(b => b.customerId);
  const uniqueActive = [...new Set(active)].length;

  document.getElementById('c-total').textContent    = allCustomers.length;
  document.getElementById('c-active').textContent   = uniqueActive;
  document.getElementById('c-bookings').textContent = bookings.length;

  renderCustomers(filteredCustomers);
}

function renderCustomers(customers) {
  const tbody = document.getElementById('cust-table-body');
  document.getElementById('cust-count').textContent = customers.length;
  document.getElementById('cust-info').textContent = `Showing ${customers.length} of ${allCustomers.length} customers`;

  if (!customers.length) {
    tbody.innerHTML = `<tr><td colspan="8"><div class="empty-state"><div class="empty-icon">👥</div><h3>No customers found</h3><p>Add a new customer to get started.</p></div></td></tr>`;
    return;
  }

  tbody.innerHTML = customers.map((c, idx) => `
    <tr>
      <td><strong>${idx + 1}</strong></td>
      <td><span style="font-family:monospace;background:var(--border-light);padding:.2rem .5rem;border-radius:4px;font-size:.8rem;">CUST${String(c.id).padStart(4,'0')}</span></td>
      <td>
        <div style="display:flex;align-items:center;gap:.6rem;">
          <div style="width:32px;height:32px;border-radius:50%;background:linear-gradient(135deg,var(--primary),var(--accent));display:grid;place-items:center;font-size:.8rem;font-weight:700;color:#fff;flex-shrink:0;">${c.name.charAt(0).toUpperCase()}</div>
          <strong>${c.name}</strong>
        </div>
      </td>
      <td>📞 ${c.phone}</td>
      <td>✉️ ${c.email || '—'}</td>
      <td style="max-width:150px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;" title="${c.address || ''}">${c.address || '—'}</td>
      <td><span style="font-size:.8rem;font-family:monospace;">${c.idProof}</span></td>
      <td>
        <div style="display:flex;gap:.4rem;">
          <button class="btn btn-sm btn-secondary btn-icon" onclick="viewCustomer(${c.id})" title="View">👁️</button>
          <button class="btn btn-sm btn-secondary btn-icon" onclick="editCustomer(${c.id})" title="Edit">✏️</button>
          <button class="btn btn-sm btn-danger btn-icon" onclick="confirmDeleteCust(${c.id},'${c.name}')" title="Delete">🗑️</button>
        </div>
      </td>
    </tr>
  `).join('');
}

function filterCustomers() {
  const q = document.getElementById('cust-search').value.toLowerCase();
  filteredCustomers = !q ? [...allCustomers] : allCustomers.filter(c =>
    c.name.toLowerCase().includes(q) ||
    c.phone.includes(q) ||
    (c.email || '').toLowerCase().includes(q) ||
    (c.address || '').toLowerCase().includes(q)
  );
  renderCustomers(filteredCustomers);
}

function openAddCustomer() {
  editingCustId = null;
  document.getElementById('cust-modal-title').innerHTML = '👤 Add New Customer';
  document.getElementById('cust-form').reset();
  document.getElementById('cust-id').value = '';
  Modal.open('cust-modal');
}

function editCustomer(id) {
  const c = allCustomers.find(x => x.id === id);
  if (!c) return;
  editingCustId = id;
  document.getElementById('cust-modal-title').innerHTML = '✏️ Edit Customer';
  document.getElementById('cust-id').value      = c.id;
  document.getElementById('cust-name').value    = c.name;
  document.getElementById('cust-phone').value   = c.phone;
  document.getElementById('cust-email').value   = c.email || '';
  document.getElementById('cust-address').value = c.address || '';
  document.getElementById('cust-idproof').value = c.idProof;
  Modal.open('cust-modal');
}

function saveCustomer(e) {
  e.preventDefault();
  const customers = Store.get('customers') || [];
  const data = {
    name:    document.getElementById('cust-name').value.trim(),
    phone:   document.getElementById('cust-phone').value.trim(),
    email:   document.getElementById('cust-email').value.trim(),
    address: document.getElementById('cust-address').value.trim(),
    idProof: document.getElementById('cust-idproof').value.trim(),
  };

  if (!data.name || !data.phone || !data.idProof) {
    Toast.error('Please fill all required fields.'); return;
  }

  if (editingCustId) {
    const idx = customers.findIndex(c => c.id === editingCustId);
    customers[idx] = { ...customers[idx], ...data };
    Toast.success('Customer updated successfully!');
  } else {
    data.id = Store.nextId('customer');
    customers.push(data);
    Toast.success('Customer added successfully!');
  }

  Store.set('customers', customers);
  Modal.close('cust-modal');
  loadCustomers();
}

function viewCustomer(id) {
  const c = allCustomers.find(x => x.id === id);
  if (!c) return;
  const bookings = Store.get('bookings') || [];
  const custBookings = bookings.filter(b => b.customerId === id);

  document.getElementById('cust-detail-body').innerHTML = `
    <div style="display:flex;align-items:center;gap:1rem;margin-bottom:1.5rem;">
      <div style="width:64px;height:64px;border-radius:50%;background:linear-gradient(135deg,var(--primary),var(--accent));display:grid;place-items:center;font-size:1.6rem;font-weight:700;color:#fff;">${c.name.charAt(0)}</div>
      <div><div style="font-size:1.15rem;font-weight:700;color:var(--text-primary);">${c.name}</div><div style="font-size:.82rem;color:var(--text-muted);">CUST${String(c.id).padStart(4,'0')}</div></div>
    </div>
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:.75rem;margin-bottom:1.25rem;">
      <div><div style="font-size:.75rem;color:var(--text-muted);text-transform:uppercase;font-weight:600;">Phone</div><div>📞 ${c.phone}</div></div>
      <div><div style="font-size:.75rem;color:var(--text-muted);text-transform:uppercase;font-weight:600;">Email</div><div>✉️ ${c.email || '—'}</div></div>
      <div><div style="font-size:.75rem;color:var(--text-muted);text-transform:uppercase;font-weight:600;">ID Proof</div><div>🪪 ${c.idProof}</div></div>
      <div><div style="font-size:.75rem;color:var(--text-muted);text-transform:uppercase;font-weight:600;">Total Bookings</div><div>📅 ${custBookings.length}</div></div>
    </div>
    <div style="margin-bottom:1.25rem;"><div style="font-size:.75rem;color:var(--text-muted);text-transform:uppercase;font-weight:600;margin-bottom:.3rem;">Address</div><div>📍 ${c.address || '—'}</div></div>
    ${custBookings.length ? `<div><div style="font-size:.82rem;font-weight:700;color:var(--text-primary);margin-bottom:.75rem;">Booking History</div>
    ${custBookings.map(b => `<div style="background:var(--bg);border-radius:var(--radius-sm);padding:.65rem .9rem;margin-bottom:.5rem;font-size:.83rem;display:flex;justify-content:space-between;align-items:center;">
      <span><strong>#${b.id}</strong> — Room ${b.roomNumber} (${b.roomType})</span>
      <span class="badge badge-${b.status === 'Checked-In' ? 'success' : b.status === 'Booked' ? 'info' : 'warning'}">${b.status}</span>
    </div>`).join('')}</div>` : ''}
    <div class="modal-footer" style="margin:.5rem -1.5rem -1.5rem;border-top:1px solid var(--border);padding:1rem 1.5rem;display:flex;gap:.75rem;justify-content:flex-end;">
      <button class="btn btn-secondary" onclick="Modal.close('view-cust-modal')">Close</button>
      <button class="btn btn-primary" onclick="Modal.close('view-cust-modal');editCustomer(${c.id})">✏️ Edit</button>
    </div>
  `;
  Modal.open('view-cust-modal');
}

function confirmDeleteCust(id, name) {
  document.getElementById('del-cust-name').textContent = name;
  document.getElementById('confirm-del-cust').onclick = () => deleteCustomer(id);
  Modal.open('del-cust-modal');
}

function deleteCustomer(id) {
  const customers = Store.get('customers') || [];
  Store.set('customers', customers.filter(c => c.id !== id));
  Modal.close('del-cust-modal');
  Toast.success('Customer deleted successfully!');
  loadCustomers();
}

function exportCustomers() {
  const headers = ['ID', 'Name', 'Phone', 'Email', 'Address', 'ID Proof'];
  const rows = filteredCustomers.map(c => [`CUST${String(c.id).padStart(4,'0')}`, c.name, c.phone, c.email || '', c.address || '', c.idProof]);
  const csv = [headers, ...rows].map(r => r.map(v => `"${v}"`).join(',')).join('\n');
  const blob = new Blob([csv], { type: 'text/csv' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a'); a.href = url; a.download = 'customers_export.csv'; a.click();
  Toast.success('Customers exported!');
}
