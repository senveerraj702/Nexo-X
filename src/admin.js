import './admin.css';

const API_BASE = (import.meta.env.VITE_API_BASE || '')
  .trim()
  .replace(/\/+$/, '')
  .replace(/\/api$/, '');
const STATUSES = ['New', 'Contacted', 'In Progress', 'Completed'];

const configBanner = document.getElementById('config-banner');
const loginView = document.getElementById('login-view');
const dashboardView = document.getElementById('dashboard-view');
const loginForm = document.getElementById('login-form');
const loginError = document.getElementById('login-error');
const btnLogout = document.getElementById('btn-logout');
const btnRefresh = document.getElementById('btn-refresh');
const searchInput = document.getElementById('search-input');
const filterButtons = document.querySelectorAll('.adm-filter');
const tbody = document.getElementById('enquiries-tbody');
const emptyState = document.getElementById('empty-state');
const dashFeedback = document.getElementById('dash-feedback');

const detailDialog = document.getElementById('detail-dialog');
const btnCloseDetail = document.getElementById('btn-close-detail');
const detailTitle = document.getElementById('detail-title');
const detailDate = document.getElementById('detail-date');
const detailGrid = document.getElementById('detail-grid');
const detailDescription = document.getElementById('detail-description');
const detailStatus = document.getElementById('detail-status');
const btnDelete = document.getElementById('btn-delete');

let activeStatus = '';
let activeSearch = '';
let currentEnquiries = [];
let selectedEnquiryId = null;
let searchTimer = 0;

const api = (path, opts = {}) =>
  fetch(`${API_BASE}${path}`, {
    credentials: 'include',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json', ...(opts.headers || {}) },
    ...opts,
  });

const fmtDate = (iso) => {
  if (!iso) return '—';
  const d = new Date(iso);
  return Number.isNaN(d.getTime())
    ? iso
    : d.toLocaleString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
};

const showBanner = (text) => {
  if (!configBanner) return;
  if (!text) {
    configBanner.hidden = true;
    configBanner.textContent = '';
    return;
  }
  configBanner.hidden = false;
  configBanner.textContent = text;
};

const setDashFeedback = (msg) => {
  if (!dashFeedback) return;
  if (!msg) {
    dashFeedback.hidden = true;
    dashFeedback.textContent = '';
    return;
  }
  dashFeedback.hidden = false;
  dashFeedback.textContent = msg;
};

const updateCounts = (counts = {}) => {
  document.getElementById('count-total').textContent = counts.total ?? 0;
  document.getElementById('count-new').textContent = counts.New ?? 0;
  document.getElementById('count-contacted').textContent = counts.Contacted ?? 0;
  document.getElementById('count-progress').textContent = counts['In Progress'] ?? 0;
  document.getElementById('count-completed').textContent = counts.Completed ?? 0;
};

const renderRows = (rows) => {
  tbody.innerHTML = '';
  emptyState.hidden = rows.length > 0;

  rows.forEach((row) => {
    const tr = document.createElement('tr');

    const tdDate = document.createElement('td');
    tdDate.textContent = fmtDate(row.created_at);

    const tdClient = document.createElement('td');
    const nameEl = document.createElement('div');
    nameEl.className = 'adm-cell-main';
    nameEl.textContent = row.name;
    const compEl = document.createElement('div');
    compEl.className = 'adm-cell-sub';
    compEl.textContent = row.company;
    tdClient.append(nameEl, compEl);

    const tdContact = document.createElement('td');
    const mailWrap = document.createElement('div');
    const mailLink = document.createElement('a');
    mailLink.href = `mailto:${row.email}`;
    mailLink.textContent = row.email;
    mailWrap.append(mailLink);
    const phoneWrap = document.createElement('div');
    phoneWrap.className = 'adm-cell-sub';
    const waDigits = String(row.phone || '').replace(/\D/g, '');
    const waLink = document.createElement('a');
    waLink.href = `https://wa.me/${waDigits}`;
    waLink.target = '_blank';
    waLink.rel = 'noopener noreferrer';
    waLink.textContent = row.phone;
    phoneWrap.append(waLink);
    tdContact.append(mailWrap, phoneWrap);

    const tdService = document.createElement('td');
    tdService.textContent = row.service;

    const tdTime = document.createElement('td');
    const timeMain = document.createElement('div');
    timeMain.textContent = row.timeline;
    const budgetSub = document.createElement('div');
    budgetSub.className = 'adm-cell-sub';
    budgetSub.textContent = row.budget || 'Budget not specified';
    tdTime.append(timeMain, budgetSub);

    const tdNotif = document.createElement('td');
    const badge = document.createElement('span');
    badge.className = `adm-pill ${row.notification_sent ? 'adm-pill-ok' : 'adm-pill-fail'}`;
    badge.textContent = row.notification_sent ? 'Sent' : 'Not Sent';
    if (!row.notification_sent && row.notification_error) {
      badge.title = row.notification_error;
    }
    tdNotif.append(badge);

    const tdStatus = document.createElement('td');
    const sel = document.createElement('select');
    sel.className = 'adm-status-select';
    sel.setAttribute('aria-label', `Status for ${row.name}`);
    STATUSES.forEach((st) => {
      const opt = document.createElement('option');
      opt.value = st;
      opt.textContent = st;
      opt.selected = row.status === st;
      sel.append(opt);
    });
    sel.addEventListener('change', () => updateStatus(row.id, sel.value));
    tdStatus.append(sel);

    const tdView = document.createElement('td');
    const viewBtn = document.createElement('button');
    viewBtn.type = 'button';
    viewBtn.className = 'adm-btn adm-btn-ghost';
    viewBtn.textContent = 'View';
    viewBtn.addEventListener('click', () => openDetail(row));
    tdView.append(viewBtn);

    tr.append(tdDate, tdClient, tdContact, tdService, tdTime, tdNotif, tdStatus, tdView);
    tbody.append(tr);
  });
};

const loadEnquiries = async () => {
  setDashFeedback('Loading enquiries...');
  const params = new URLSearchParams();
  if (activeStatus) params.set('status', activeStatus);
  if (activeSearch) params.set('search', activeSearch);

  try {
    const res = await api(`/api/admin/enquiries?${params.toString()}`);
    if (res.status === 401) {
      showLogin();
      return;
    }
    const data = await res.json();
    if (!res.ok || !data.ok) {
      throw new Error(data.message || 'Could not load enquiries.');
    }
    currentEnquiries = data.enquiries || [];
    updateCounts(data.counts);
    renderRows(currentEnquiries);
    setDashFeedback('');
  } catch (err) {
    setDashFeedback(err.message || 'Failed to connect to the backend API.');
  }
};

const updateStatus = async (id, status) => {
  try {
    const res = await api(`/api/admin/enquiries/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
    const data = await res.json();
    if (!res.ok || !data.ok) throw new Error(data.message || 'Status update failed.');
    setDashFeedback(`Status updated to "${status}".`);
    await loadEnquiries();
  } catch (err) {
    setDashFeedback(err.message || 'Could not update status.');
  }
};

const openDetail = (row) => {
  selectedEnquiryId = row.id;
  detailDate.textContent = `Submitted ${fmtDate(row.created_at)}`;
  detailTitle.textContent = `${row.name} — ${row.company}`;
  detailDescription.textContent = row.description;
  detailStatus.value = row.status;

  detailGrid.innerHTML = '';
  const items = [
    ['Email', row.email],
    ['Phone / WhatsApp', row.phone],
    ['Service', row.service],
    ['Budget', row.budget || 'Not specified'],
    ['Timeline', row.timeline],
    ['Email Notification', row.notification_sent ? 'Sent' : `Not sent (${row.notification_error || 'pending'})`],
  ];
  items.forEach(([k, v]) => {
    const wrap = document.createElement('div');
    const dt = document.createElement('dt');
    dt.textContent = k;
    const dd = document.createElement('dd');
    dd.textContent = v;
    wrap.append(dt, dd);
    detailGrid.append(wrap);
  });

  detailDialog.showModal();
};

const showLogin = () => {
  loginView.hidden = false;
  dashboardView.hidden = true;
  btnLogout.hidden = true;
};

const showDashboard = () => {
  loginView.hidden = true;
  dashboardView.hidden = false;
  btnLogout.hidden = false;
  loadEnquiries();
};

const checkSession = async () => {
  try {
    const res = await api('/api/admin/session');
    if (!res.ok) throw new Error('Backend server returned an error.');
    const data = await res.json();

    const missing = [];
    if (!data.supabaseConfigured) missing.push('Supabase (SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY)');
    if (!data.emailConfigured) missing.push('Resend Email (RESEND_API_KEY)');
    if (!data.adminConfigured) missing.push('Admin Auth (ADMIN_PASSWORD, SESSION_SECRET)');
    showBanner(
      missing.length
        ? `Server environment not fully configured yet: ${missing.join(' · ')}. Set these in server/.env.`
        : ''
    );

    if (data.authenticated) {
      showDashboard();
    } else {
      showLogin();
    }
  } catch {
    showBanner(
      'Backend API is not reachable. Start the Express server (cd server && npm start) or configure VITE_API_BASE.'
    );
    showLogin();
  }
};

loginForm?.addEventListener('submit', async (e) => {
  e.preventDefault();
  loginError.textContent = '';
  const password = String(new FormData(loginForm).get('password') || '');
  try {
    const res = await api('/api/admin/login', {
      method: 'POST',
      body: JSON.stringify({ password }),
    });
    const data = await res.json();
    if (!res.ok || !data.ok) {
      loginError.textContent = data.message || 'Sign in failed.';
      return;
    }
    loginForm.reset();
    showDashboard();
  } catch {
    loginError.textContent = 'Cannot reach backend server.';
  }
});

btnLogout?.addEventListener('click', async () => {
  await api('/api/admin/logout', { method: 'POST' }).catch(() => {});
  showLogin();
});

btnRefresh?.addEventListener('click', () => loadEnquiries());

searchInput?.addEventListener('input', () => {
  window.clearTimeout(searchTimer);
  searchTimer = window.setTimeout(() => {
    activeSearch = searchInput.value.trim();
    loadEnquiries();
  }, 240);
});

filterButtons.forEach((btn) => {
  btn.addEventListener('click', () => {
    filterButtons.forEach((b) => b.classList.toggle('is-active', b === btn));
    activeStatus = btn.dataset.status || '';
    loadEnquiries();
  });
});

btnCloseDetail?.addEventListener('click', () => detailDialog.close());
detailDialog?.addEventListener('click', (e) => {
  if (e.target === detailDialog) detailDialog.close();
});

detailStatus?.addEventListener('change', async () => {
  if (!selectedEnquiryId) return;
  await updateStatus(selectedEnquiryId, detailStatus.value);
});

btnDelete?.addEventListener('click', async () => {
  if (!selectedEnquiryId) return;
  if (!window.confirm('Delete this enquiry permanently from Supabase?')) return;
  try {
    const res = await api(`/api/admin/enquiries/${encodeURIComponent(selectedEnquiryId)}`, {
      method: 'DELETE',
    });
    const data = await res.json();
    if (!res.ok || !data.ok) throw new Error(data.message || 'Delete failed.');
    detailDialog.close();
    setDashFeedback('Enquiry deleted.');
    await loadEnquiries();
  } catch (err) {
    setDashFeedback(err.message || 'Could not delete enquiry.');
  }
});

checkSession();

