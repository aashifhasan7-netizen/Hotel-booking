/* =====================================================
   rooms.js — Room Management Logic
   ===================================================== */

let allRooms = [];
let filteredRooms = [];
let editingRoomId = null;

document.addEventListener('DOMContentLoaded', () => {
  Auth.requireAuth();
  loadRooms();
});

function loadRooms() {
  allRooms = Store.get('rooms') || [];
  filteredRooms = [...allRooms];
  renderStats();
  renderTable(filteredRooms);
}

function renderStats() {
  const avail = allRooms.filter(r => r.status === 'Available').length;
  const occ   = allRooms.filter(r => r.status === 'Occupied').length;
  const avgP  = allRooms.length ? Math.round(allRooms.reduce((s, r) => s + r.price, 0) / allRooms.length) : 0;
  document.getElementById('r-total').textContent     = allRooms.length;
  document.getElementById('r-available').textContent = avail;
  document.getElementById('r-occupied').textContent  = occ;
  document.getElementById('r-avg-price').textContent = Utils.formatCurrency(avgP);
}

function renderTable(rooms) {
  const tbody = document.getElementById('rooms-table-body');
  document.getElementById('room-count').textContent = rooms.length;
  document.getElementById('room-pagination-info').textContent = `Showing ${rooms.length} of ${allRooms.length} rooms`;

  if (!rooms.length) {
    tbody.innerHTML = `<tr><td colspan="8"><div class="empty-state"><div class="empty-icon">🛏️</div><h3>No rooms found</h3><p>Add a new room or clear the filters.</p></div></td></tr>`;
    return;
  }

  tbody.innerHTML = rooms.map((room, idx) => `
    <tr>
      <td><strong>${idx + 1}</strong></td>
      <td><strong style="color:var(--primary)">Room ${room.number}</strong></td>
      <td>${typeIcon(room.type)} ${room.type}</td>
      <td>Floor ${room.floor || 1}</td>
      <td><strong>${Utils.formatCurrency(room.price)}</strong></td>
      <td style="max-width:180px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;" title="${room.description || ''}">${room.description || '—'}</td>
      <td><span class="badge badge-${room.status === 'Available' ? 'success' : 'danger'}">${room.status}</span></td>
      <td>
        <div style="display:flex;gap:.4rem;">
          <button class="btn btn-sm btn-secondary btn-icon" onclick="editRoom(${room.id})" title="Edit">✏️</button>
          <button class="btn btn-sm ${room.status === 'Available' ? 'btn-warning' : 'btn-success'} btn-icon" onclick="toggleStatus(${room.id})" title="Toggle Status">${room.status === 'Available' ? '🔴' : '✅'}</button>
          <button class="btn btn-sm btn-danger btn-icon" onclick="confirmDelete(${room.id},'${room.number}')" title="Delete">🗑️</button>
        </div>
      </td>
    </tr>
  `).join('');
}

function typeIcon(type) {
  const icons = { 'Single Room': '🛏️', 'Double Room': '🛏️🛏️', 'Deluxe Room': '✨', 'Suite Room': '👑' };
  return icons[type] || '🏠';
}

function filterRooms() {
  const q      = document.getElementById('room-search').value.toLowerCase();
  const type   = document.getElementById('filter-type').value;
  const status = document.getElementById('filter-status').value;

  filteredRooms = allRooms.filter(r =>
    (!q || r.number.toLowerCase().includes(q) || r.type.toLowerCase().includes(q) || (r.description || '').toLowerCase().includes(q)) &&
    (!type || r.type === type) &&
    (!status || r.status === status)
  );
  renderTable(filteredRooms);
}

function clearFilters() {
  document.getElementById('room-search').value = '';
  document.getElementById('filter-type').value = '';
  document.getElementById('filter-status').value = '';
  filterRooms();
}

function openAddModal() {
  editingRoomId = null;
  document.getElementById('room-modal-title').innerHTML = '🛏️ Add New Room';
  document.getElementById('room-form').reset();
  document.getElementById('room-id').value = '';
  Modal.open('room-modal');
}

function editRoom(id) {
  const room = allRooms.find(r => r.id === id);
  if (!room) return;
  editingRoomId = id;
  document.getElementById('room-modal-title').innerHTML = '✏️ Edit Room';
  document.getElementById('room-id').value          = room.id;
  document.getElementById('room-number').value      = room.number;
  document.getElementById('room-floor').value       = room.floor || 1;
  document.getElementById('room-type').value        = room.type;
  document.getElementById('room-price').value       = room.price;
  document.getElementById('room-status').value      = room.status;
  document.getElementById('room-description').value = room.description || '';
  Modal.open('room-modal');
}

function saveRoom(e) {
  e.preventDefault();
  const rooms = Store.get('rooms') || [];
  const data = {
    number:      document.getElementById('room-number').value.trim(),
    floor:       parseInt(document.getElementById('room-floor').value) || 1,
    type:        document.getElementById('room-type').value,
    price:       parseFloat(document.getElementById('room-price').value),
    status:      document.getElementById('room-status').value,
    description: document.getElementById('room-description').value.trim(),
  };

  if (!data.number || !data.type || !data.price) {
    Toast.error('Please fill in all required fields.');
    return;
  }

  // Check duplicate room number
  const dup = rooms.find(r => r.number === data.number && r.id !== editingRoomId);
  if (dup) { Toast.error(`Room number ${data.number} already exists!`); return; }

  if (editingRoomId) {
    const idx = rooms.findIndex(r => r.id === editingRoomId);
    rooms[idx] = { ...rooms[idx], ...data };
    Toast.success('Room updated successfully!');
  } else {
    data.id = Store.nextId('room');
    rooms.push(data);
    Toast.success('Room added successfully!');
  }

  Store.set('rooms', rooms);
  Modal.close('room-modal');
  loadRooms();
}

function toggleStatus(id) {
  const rooms = Store.get('rooms') || [];
  const idx = rooms.findIndex(r => r.id === id);
  if (idx === -1) return;
  const prev = rooms[idx].status;
  rooms[idx].status = prev === 'Available' ? 'Occupied' : 'Available';
  Store.set('rooms', rooms);
  Toast.info(`Room ${rooms[idx].number} marked as ${rooms[idx].status}`);
  loadRooms();
}

function confirmDelete(id, num) {
  document.getElementById('delete-room-num').textContent = `Room ${num}`;
  const btn = document.getElementById('confirm-delete-btn');
  btn.onclick = () => deleteRoom(id);
  Modal.open('delete-modal');
}

function deleteRoom(id) {
  const rooms = Store.get('rooms') || [];
  const updated = rooms.filter(r => r.id !== id);
  Store.set('rooms', updated);
  Modal.close('delete-modal');
  Toast.success('Room deleted successfully!');
  loadRooms();
}

function exportRooms() {
  const headers = ['Room No', 'Type', 'Floor', 'Price/Night', 'Status', 'Description'];
  const rows = filteredRooms.map(r => [r.number, r.type, r.floor || 1, r.price, r.status, r.description || '']);
  const csv = [headers, ...rows].map(r => r.join(',')).join('\n');
  const blob = new Blob([csv], { type: 'text/csv' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = 'rooms_export.csv'; a.click();
  Toast.success('Rooms exported as CSV!');
}
