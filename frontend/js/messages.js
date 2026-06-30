/* ==================================================
   messages.js — Staff Inbox
   Hotel Management System
   ================================================== */

const MSG_API = `${API_BASE}/messages`;
let allMessages = [];
let currentFilter = 'all';

// ─── Init ────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  Auth.requireAuth();
  refreshMessages();
});

// ─── Load Messages ───────────────────────────────────
async function refreshMessages() {
  try {
    const res = await fetch(MSG_API);
    if (!res.ok) throw new Error('Failed to fetch');
    allMessages = await res.json();
    renderStats();
    renderMessages();
    updateNavBadge();
  } catch (e) {
    // Fallback to localStorage demo data
    allMessages = Store.get('messages') || [];
    renderStats();
    renderMessages();
  }
}

function renderStats() {
  const unread   = allMessages.filter(m => m.status === 'Unread').length;
  const read     = allMessages.filter(m => m.status === 'Read').length;
  const resolved = allMessages.filter(m => m.status === 'Resolved').length;
  document.getElementById('st-unread').textContent   = unread;
  document.getElementById('st-read').textContent     = read;
  document.getElementById('st-resolved').textContent = resolved;
  document.getElementById('st-total').textContent    = allMessages.length;
}

function updateNavBadge() {
  const badge = document.getElementById('nav-unread-badge');
  const count = allMessages.filter(m => m.status === 'Unread').length;
  if (badge) {
    badge.textContent = count;
    badge.style.display = count > 0 ? 'inline-flex' : 'none';
  }
}

// ─── Filter ──────────────────────────────────────────
function setFilter(filter, btn) {
  currentFilter = filter;
  document.querySelectorAll('.filter-tab').forEach(t => t.classList.remove('active'));
  btn.classList.add('active');
  renderMessages();
}

function getFiltered() {
  if (currentFilter === 'all') return allMessages;
  if (currentFilter.startsWith('type:')) {
    const type = currentFilter.split(':')[1];
    return allMessages.filter(m => m.type === type);
  }
  return allMessages.filter(m => m.status === currentFilter);
}

// ─── Render Messages ─────────────────────────────────
function renderMessages() {
  const container = document.getElementById('messages-container');
  const filtered  = getFiltered();

  if (filtered.length === 0) {
    container.innerHTML = `
      <div class="empty-inbox">
        <div class="empty-icon">📭</div>
        <h3 style="color:var(--text-primary);margin-bottom:.5rem;">No messages found</h3>
        <p>No messages match the current filter.</p>
      </div>`;
    return;
  }

  container.innerHTML = filtered.map(msg => `
    <div class="msg-card ${msg.status === 'Unread' ? 'unread' : ''}" id="msg-${msg.id}">
      <div class="msg-card-header">
        <div class="msg-guest-avatar">${msg.guestName ? msg.guestName.charAt(0).toUpperCase() : '?'}</div>
        <div style="flex:1;">
          <div class="msg-guest-name">${msg.guestName}</div>
          <div class="msg-guest-contact">📧 ${msg.guestEmail || '—'} &nbsp;|&nbsp; 📞 ${msg.guestPhone || '—'}</div>
        </div>
        <span class="msg-type-pill ${msg.type}">${msg.type}</span>
        <span class="status-pill ${msg.status}">${msg.status}</span>
        <span class="msg-time">${formatMsgTime(msg.createdAt)}</span>
      </div>
      <div class="msg-subject">📌 ${msg.subject}</div>
      <div class="msg-body">${msg.message}</div>
      ${msg.staffReply ? `
        <div class="msg-reply">
          <div class="msg-reply-label">✅ Staff Reply — ${formatMsgTime(msg.repliedAt)}</div>
          <div style="color:var(--text-primary);font-size:.88rem;">${msg.staffReply}</div>
        </div>` : ''}
      <div class="msg-actions">
        ${msg.status === 'Unread' ? `<button class="btn btn-sm btn-secondary" onclick="markRead(${msg.id})">👁️ Mark Read</button>` : ''}
        ${msg.status !== 'Resolved' ? `<button class="btn btn-sm btn-primary" onclick="openReply(${msg.id})">💬 Reply</button>` : ''}
        ${msg.status !== 'Resolved' ? `<button class="btn btn-sm btn-success" style="background:var(--success,#43A047);color:#fff;border:none;" onclick="resolveMsg(${msg.id})">✅ Resolve</button>` : ''}
        <button class="btn btn-sm btn-danger" onclick="deleteMsg(${msg.id})">🗑️ Delete</button>
      </div>
    </div>
  `).join('');
}

// ─── Actions ─────────────────────────────────────────
async function markRead(id) {
  try {
    await fetch(`${MSG_API}/${id}/read`, { method: 'PUT' });
  } catch (_) {}
  const msg = allMessages.find(m => m.id === id);
  if (msg) msg.status = 'Read';
  renderStats();
  renderMessages();
  updateNavBadge();
  Toast.success('Message marked as read.');
}

async function resolveMsg(id) {
  try {
    await fetch(`${MSG_API}/${id}/status`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: 'Resolved' })
    });
  } catch (_) {}
  const msg = allMessages.find(m => m.id === id);
  if (msg) msg.status = 'Resolved';
  renderStats();
  renderMessages();
  Toast.success('Message resolved.');
}

async function deleteMsg(id) {
  if (!confirm('Delete this message permanently?')) return;
  try {
    await fetch(`${MSG_API}/${id}`, { method: 'DELETE' });
  } catch (_) {}
  allMessages = allMessages.filter(m => m.id !== id);
  renderStats();
  renderMessages();
  updateNavBadge();
  Toast.success('Message deleted.');
}

async function deleteAllResolved() {
  const resolved = allMessages.filter(m => m.status === 'Resolved');
  if (resolved.length === 0) { Toast.info('No resolved messages to clear.'); return; }
  if (!confirm(`Delete all ${resolved.length} resolved messages?`)) return;
  for (const m of resolved) {
    try { await fetch(`${MSG_API}/${m.id}`, { method: 'DELETE' }); } catch (_) {}
  }
  allMessages = allMessages.filter(m => m.status !== 'Resolved');
  renderStats();
  renderMessages();
  Toast.success(`${resolved.length} resolved messages cleared.`);
}

// ─── Reply Modal ──────────────────────────────────────
function openReply(id) {
  const msg = allMessages.find(m => m.id === id);
  if (!msg) return;
  document.getElementById('reply-msg-id').value = id;
  document.getElementById('reply-text').value = msg.staffReply || '';
  document.getElementById('reply-guest-info').innerHTML = `
    <strong>${msg.guestName}</strong> &nbsp;•&nbsp; ${msg.guestEmail} &nbsp;•&nbsp; ${msg.guestPhone || ''}<br/>
    <span style="font-size:.82rem;color:var(--text-secondary);">Subject: ${msg.subject}</span>`;
  Modal.open('reply-modal');
}

async function sendReply() {
  const id    = parseInt(document.getElementById('reply-msg-id').value);
  const reply = document.getElementById('reply-text').value.trim();
  if (!reply) { Toast.warning('Please enter a reply.'); return; }
  try {
    const res = await fetch(`${MSG_API}/${id}/reply`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ reply })
    });
    if (res.ok) {
      const updated = await res.json();
      const idx = allMessages.findIndex(m => m.id === id);
      if (idx > -1) allMessages[idx] = updated;
    }
  } catch (_) {
    // localStorage fallback
    const msg = allMessages.find(m => m.id === id);
    if (msg) { msg.staffReply = reply; msg.status = 'Resolved'; msg.repliedAt = new Date().toISOString(); }
  }
  Modal.close('reply-modal');
  renderStats();
  renderMessages();
  Toast.success('Reply sent and message marked as Resolved! ✅');
}

// ─── Utility ─────────────────────────────────────────
function formatMsgTime(dateStr) {
  if (!dateStr) return '—';
  const d = new Date(dateStr);
  return d.toLocaleString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
}
