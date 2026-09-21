(function() {
  'use strict';

  const isLocal = typeof window !== 'undefined' && (
    window.location.protocol === 'file:' ||
    !window.location.hostname ||
    window.location.hostname === 'localhost' ||
    window.location.hostname === '127.0.0.1' ||
    window.location.hostname === '::1'
  );
  const API_BASE_URL = isLocal ? 'http://localhost:3001/api' : 'https://cdcapi.onrender.com/api';

  const yearEl = document.getElementById('year');
  if (yearEl) yearEl.textContent = new Date().getFullYear();

  const state = {
    currentUsername: null,
    currentUserId: null,
    currentLedgerId: null,
    selectedDatabase: null,
    machines: [],
    currentScreen: 'login',
    currentAuditGRN: null,
    currentInspectionParameters: [],
    dashboard: {
      startDate: null,
      endDate: null,
      data: [],
      filteredData: [],
    },
    pendingGRNsFull: [],
    jobCardResultsData: [],
  };

  const SESSION_KEY = 'raw_qc_session';
  const SESSION_ID_KEY = 'raw_qc_session_id';

  const elements = {
    loginSection: document.getElementById('login-section'),
    runningProcessesSection: document.getElementById('running-processes-section'),
    auditFormSection: document.getElementById('audit-form-section'),
    loginForm: document.getElementById('login-form'),
    usernameInput: document.getElementById('username'),
    databaseSelect: document.getElementById('database'),
    loginError: document.getElementById('login-error'),
    userInfo: document.getElementById('user-info'),
    logoutBtn: document.getElementById('btn-logout'),
    runningProcessesList: document.getElementById('running-processes-list'),
    noRunningProcesses: document.getElementById('no-running-processes'),
    runningProcessesCount: document.getElementById('running-processes-count'),
    headerSearchAuditedWrap: document.getElementById('header-search-audited-wrap'),
    searchAuditedGrnInput: document.getElementById('search-audited-grn-input'),
    btnSearchAuditedGrn: document.getElementById('btn-search-audited-grn'),
    searchAuditedGrnError: document.getElementById('search-audited-grn-error'),
    pendingGrnFilterInput: document.getElementById('pending-grn-filter-input'),
    btnExportPendingGrn: document.getElementById('btn-export-pending-grn'),
    jobCardResultsModal: document.getElementById('job-card-results-modal'),
    jobCardResultsModalTitle: document.getElementById('job-card-results-modal-title'),
    jobCardModalEmpty: document.getElementById('job-card-modal-empty'),
    jobCardModalTableWrap: document.getElementById('job-card-modal-table-wrap'),
    jobCardModalTableHead: document.getElementById('job-card-modal-table-head'),
    jobCardModalTableBody: document.getElementById('job-card-modal-table-body'),
    btnJobCardResultsClose: document.getElementById('btn-job-card-results-close'),
    btnJobCardResultsDone: document.getElementById('btn-job-card-results-done'),
    btnJobCardExportExcel: document.getElementById('btn-job-card-export-excel'),
    inspectionForm: document.getElementById('inspection-form'),
    inspectionFields: document.getElementById('inspection-fields'),
    auditVoucherNo: document.getElementById('audit-voucher-no'),
    auditVoucherDate: document.getElementById('audit-voucher-date'),
    auditManufacturer: document.getElementById('audit-manufacturer'),
    auditItemType: document.getElementById('audit-item-type'),
    btnBackToProcesses: document.getElementById('btn-back-to-processes'),
    btnCancelAudit: document.getElementById('btn-cancel-audit'),
    dashboardBtn: document.getElementById('btn-dashboard'),
    dashboardModal: document.getElementById('dashboard-modal'),
    dashboardModalForm: document.getElementById('dashboard-modal-form'),
    dashboardStartDateInput: document.getElementById('dashboard-start-date'),
    dashboardEndDateInput: document.getElementById('dashboard-end-date'),
    dashboardModalClose: document.getElementById('btn-dashboard-modal-close'),
    dashboardModalCancel: document.getElementById('btn-dashboard-modal-cancel'),
    dashboardSection: document.getElementById('dashboard-section'),
    dashboardTableContainer: document.getElementById('dashboard-table-container'),
    dashboardTableHead: document.getElementById('dashboard-table-head'),
    dashboardTableBody: document.getElementById('dashboard-table-body'),
    dashboardPersonFilter: document.getElementById('dashboard-person-filter'),
    dashboardFetchBtn: document.getElementById('btn-dashboard-fetch'),
    dashboardEmptyState: document.getElementById('dashboard-empty-state'),
    dashboardDateRange: document.getElementById('dashboard-date-range'),
    btnBackToProcessesFromDashboard: document.getElementById('btn-back-to-processes-from-dashboard'),
    dashboardAuditDetailModal: document.getElementById('dashboard-audit-detail-modal'),
    dashboardAuditDetailModalTitle: document.getElementById('dashboard-audit-detail-modal-title'),
    dashboardAuditDetailEmpty: document.getElementById('dashboard-audit-detail-empty'),
    dashboardAuditDetailTableWrap: document.getElementById('dashboard-audit-detail-table-wrap'),
    dashboardAuditDetailTableHead: document.getElementById('dashboard-audit-detail-table-head'),
    dashboardAuditDetailTableBody: document.getElementById('dashboard-audit-detail-table-body'),
    btnDashboardAuditDetailClose: document.getElementById('btn-dashboard-audit-detail-close'),
    btnDashboardAuditDetailDone: document.getElementById('btn-dashboard-audit-detail-done'),
    loadingOverlay: document.getElementById('loading-overlay'),
    btnAddParameter: document.getElementById('btn-add-parameter'),
    addParameterModal: document.getElementById('add-parameter-modal'),
    addParameterForm: document.getElementById('add-parameter-form'),
    addParamItemType: document.getElementById('add-param-item-type'),
    addParamSections: document.getElementById('add-param-sections'),
    btnAddParamSection: document.getElementById('btn-add-param-section'),
    btnAddParameterModalClose: document.getElementById('btn-add-parameter-modal-close'),
    btnAddParameterCancel: document.getElementById('btn-add-parameter-cancel'),
    addParameterError: document.getElementById('add-parameter-error'),
    btnModifyItemGroup: document.getElementById('btn-modify-item-group'),
    modifyItemGroupModal: document.getElementById('modify-item-group-modal'),
    modifyItemGroupSelect: document.getElementById('modify-item-group-select'),
    modifyItemGroupError: document.getElementById('modify-item-group-error'),
    modifyItemGroupLoading: document.getElementById('modify-item-group-loading'),
    modifyItemGroupList: document.getElementById('modify-item-group-list'),
    modifyItemGroupTbody: document.getElementById('modify-item-group-tbody'),
    modifyItemGroupEmpty: document.getElementById('modify-item-group-empty'),
    btnModifyItemGroupClose: document.getElementById('btn-modify-item-group-close'),
    btnModifyItemGroupDone: document.getElementById('btn-modify-item-group-done'),
  };

  function showLoading() {
    if (elements.loadingOverlay) elements.loadingOverlay.classList.remove('hidden');
  }

  function hideLoading() {
    elements.loadingOverlay?.classList.add('hidden');
  }

  const DEFAULT_DASHBOARD_RANGE_DAYS = 30;

  function formatDateForInput(date) {
    if (!(date instanceof Date) || Number.isNaN(date.getTime())) return '';
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    return y + '-' + m + '-' + d;
  }

  function formatDateForDisplay(dateStr) {
    if (!dateStr) return '';
    const d = new Date(dateStr);
    if (Number.isNaN(d.getTime())) return dateStr;
    return d.toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' });
  }

  function formatDateTimeForDisplay(value) {
    if (value == null || value === '') return '';
    const d = value instanceof Date ? value : new Date(value);
    if (Number.isNaN(d.getTime())) return String(value);
    return d.toLocaleString(undefined, { year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
  }

  /**
   * Same logic as backend computeValidationStatus.
   * tolerance: standard (targetValue or standardValue) ± (tolerance% of standard); returns 'Ok' | 'Not Ok' | 'NA'.
   * dropdown: 'Ok' when value selected, else 'NA'.
   * value: 'NA'.
   */
  function computeValidationStatusFrontend(paramType, paramToleranceValue, actualValue, targetValue, standardValue) {
    const typeVal = (paramType || '').toString().toLowerCase();
    const actual = (actualValue != null ? String(actualValue).trim() : '');
    if (typeVal === 'value') return 'NA';
    if (typeVal === 'dropdown' || typeVal === 'combo') {
      return actual !== '' ? 'Ok' : 'NA';
    }
    if (typeVal === 'tolerance') {
      const standardRaw = targetValue != null && targetValue !== '' ? targetValue : (standardValue != null && standardValue !== '' ? standardValue : null);
      const standard = standardRaw != null ? parseFloat(String(standardRaw)) : NaN;
      const tolerance = paramToleranceValue != null && paramToleranceValue !== '' ? parseFloat(String(paramToleranceValue)) : NaN;
      const actualNum = actual !== '' ? parseFloat(actual) : NaN;
      if (Number.isNaN(standard) || Number.isNaN(tolerance) || Number.isNaN(actualNum)) return 'NA';
      const low = standard - ((tolerance / 100) * standard);
      const high = standard + ((tolerance / 100) * standard);
      return (actualNum >= low && actualNum <= high) ? 'Ok' : 'Not Ok';
    }
    return 'NA';
  }

  const VALIDATION_TICK_HTML = '<span class="validation-icon validation-tick" aria-label="Ok"><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" width="22" height="22"><path d="M9 16.2L4.8 12l-1.4 1.4L9 19 21 7l-1.4-1.4L9 16.2z"/></svg></span>';
  const VALIDATION_CROSS_HTML = '<span class="validation-icon validation-cross" aria-label="Not Ok"><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" width="22" height="22"><path d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z"/></svg></span>';

  function updateValidationIndicator(inputOrSelect) {
    const wrap = inputOrSelect.closest('.inspection-field');
    if (!wrap) return;
    let indicator = wrap.querySelector('.validation-indicator');
    if (!indicator) return;
    const paramType = inputOrSelect.dataset.paramType || '';
    const toleranceValue = inputOrSelect.dataset.toleranceValue;
    const targetValue = inputOrSelect.dataset.targetValue;
    const standardValue = inputOrSelect.dataset.standardValue || '';
    const actual = (inputOrSelect.value != null ? String(inputOrSelect.value).trim() : '');
    const status = computeValidationStatusFrontend(paramType, toleranceValue, actual, targetValue, standardValue);
    indicator.innerHTML = '';
    indicator.classList.remove('validation-ok', 'validation-not-ok');
    if (status === 'Ok') {
      indicator.classList.add('validation-ok');
      indicator.innerHTML = VALIDATION_TICK_HTML;
    } else if (status === 'Not Ok') {
      indicator.classList.add('validation-not-ok');
      indicator.innerHTML = VALIDATION_CROSS_HTML;
    }
  }

  function getDefaultDashboardRange() {
    const end = new Date();
    const start = new Date(end.getTime() - DEFAULT_DASHBOARD_RANGE_DAYS * 24 * 60 * 60 * 1000);
    return { start: formatDateForInput(start), end: formatDateForInput(end) };
  }

  function escapeHtml(v) {
    if (v == null) return '-';
    return String(v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#039;');
  }

  function humanizeKey(key) {
    if (!key) return '';
    return key.replace(/_/g, ' ').replace(/([a-z])([A-Z])/g, '$1 $2').replace(/\s+/g, ' ').replace(/^./, c => c.toUpperCase()).trim();
  }

  function getRowUserName(row) {
    return row?.UserName ?? row?.Username ?? row?.username ?? row?.QCPerson ?? '';
  }

  function getRowUserId(row) {
    if (row == null) return null;
    const id = row.UserID ?? row.userid ?? row.UserId;
    if (id != null && id !== '') {
      const n = parseInt(id, 10);
      if (!Number.isNaN(n)) return n;
    }
    return null;
  }

  function isEntryCountColumn(col) {
    return col && String(col).toLowerCase().replace(/[\s_]/g, '') === 'entrycount';
  }

  function formatTableCellValue(value) {
    if (value == null || value === '') return '-';
    if (typeof value === 'number' && Number.isFinite(value)) return value.toLocaleString();
    if (value instanceof Date) return formatDateTimeForDisplay(value);
    if (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)) return formatDateForDisplay(value);
    if (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}/.test(value)) return formatDateTimeForDisplay(value);
    return value;
  }

  function setDashboardModalValues() {
    if (!elements.dashboardStartDateInput || !elements.dashboardEndDateInput) return;
    if (state.dashboard.startDate && state.dashboard.endDate) {
      elements.dashboardStartDateInput.value = state.dashboard.startDate;
      elements.dashboardEndDateInput.value = state.dashboard.endDate;
      return;
    }
    const def = getDefaultDashboardRange();
    elements.dashboardStartDateInput.value = def.start;
    elements.dashboardEndDateInput.value = def.end;
  }

  function openDashboardModal() {
    if (!elements.dashboardModal) return;
    setDashboardModalValues();
    elements.dashboardModal.classList.remove('hidden');
    elements.dashboardStartDateInput?.focus();
  }

  function closeDashboardModal() {
    elements.dashboardModal?.classList.add('hidden');
  }

  function resetDashboardState() {
    state.dashboard = { startDate: null, endDate: null, data: [], filteredData: [] };
    if (elements.dashboardTableHead) elements.dashboardTableHead.innerHTML = '';
    if (elements.dashboardTableBody) elements.dashboardTableBody.innerHTML = '';
    elements.dashboardTableContainer?.classList.add('hidden');
    elements.dashboardEmptyState?.classList.add('hidden');
    if (elements.dashboardDateRange) elements.dashboardDateRange.textContent = '';
    if (elements.dashboardPersonFilter) elements.dashboardPersonFilter.innerHTML = '<option value="">All QC Persons</option>';
  }

  function updateDashboardDateRangeLabel() {
    if (!elements.dashboardDateRange) return;
    elements.dashboardDateRange.textContent = (state.dashboard.startDate && state.dashboard.endDate)
      ? formatDateForDisplay(state.dashboard.startDate) + ' – ' + formatDateForDisplay(state.dashboard.endDate)
      : '';
  }

  function showError(msg, el) {
    if (el) el.textContent = msg;
  }

  function clearError(el) {
    if (el) el.textContent = '';
  }

  function saveSession(data) {
    try {
      localStorage.setItem(SESSION_KEY, JSON.stringify(data));
      localStorage.setItem(SESSION_ID_KEY, Date.now() + '_' + Math.random().toString(36).substr(2, 9));
    } catch (e) { console.error(e); }
  }

  function loadSession() {
    try {
      const s = localStorage.getItem(SESSION_KEY);
      return s ? JSON.parse(s) : null;
    } catch (e) { return null; }
  }

  function clearSession() {
    try {
      localStorage.removeItem(SESSION_KEY);
      localStorage.removeItem(SESSION_ID_KEY);
    } catch (e) {}
  }

  function restoreSession() {
    const data = loadSession();
    if (data) {
      state.currentUsername = data.username;
      state.currentUserId = data.userId;
      state.currentLedgerId = data.ledgerId;
      state.selectedDatabase = data.database;
      state.machines = data.machines || [];
      updateUserInfo();
      showPendingGRNsSection();
      return true;
    }
    return false;
  }

  window.addEventListener('storage', function(e) {
    if (e.key === SESSION_KEY && e.newValue === null) {
      logout();
    }
  });

  function showSection(section, screenName) {
    [elements.loginSection, elements.runningProcessesSection, elements.auditFormSection, elements.dashboardSection].forEach(s => { if (s) s.classList.add('hidden'); });
    if (section) {
      section.classList.remove('hidden');
      if (screenName) state.currentScreen = screenName;
      if (screenName !== 'login') {
        if (elements.logoutBtn) elements.logoutBtn.classList.remove('hidden');
        if (elements.dashboardBtn && state.currentUsername) elements.dashboardBtn.classList.remove('hidden');
        if (elements.btnAddParameter && state.currentUsername) elements.btnAddParameter.classList.remove('hidden');
        if (elements.headerSearchAuditedWrap && state.currentUsername) elements.headerSearchAuditedWrap.classList.remove('hidden');
      } else {
        if (elements.logoutBtn) elements.logoutBtn.classList.add('hidden');
        if (elements.dashboardBtn) elements.dashboardBtn.classList.add('hidden');
        if (elements.btnAddParameter) elements.btnAddParameter.classList.add('hidden');
        if (elements.headerSearchAuditedWrap) elements.headerSearchAuditedWrap.classList.add('hidden');
      }
    }
  }

  async function apiRequest(endpoint, options) {
    options = options || {};
    const url = API_BASE_URL + '/' + endpoint.replace(/^\//, '');
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), 180000);
    try {
      const res = await fetch(url, {
        ...options,
        headers: { 'Content-Type': 'application/json', 'Accept': 'application/json', ...(options.headers || {}) },
        credentials: 'include',
        signal: ctrl.signal,
      });
      clearTimeout(t);
      const text = await res.text();
      let data;
      try { data = text ? JSON.parse(text) : {}; } catch (_) {
        if (!res.ok) throw new Error('Invalid response from server');
        data = {};
      }
      if (!res.ok) throw new Error(data.error || 'Request failed ' + res.status);
      return data;
    } catch (err) {
      clearTimeout(t);
      if (err.name === 'AbortError') throw new Error('Request timeout');
      throw err;
    }
  }

  async function login(username, database) {
    showLoading();
    clearError(elements.loginError);
    try {
      const data = await apiRequest('auth/login?username=' + encodeURIComponent(username) + '&database=' + encodeURIComponent(database) + '&_t=' + Date.now());
      if (data.status === true) {
        state.currentUsername = username;
        state.currentUserId = data.userId;
        state.currentLedgerId = data.ledgerId;
        state.selectedDatabase = database;
        state.machines = data.machines || [];
        saveSession({ username, userId: data.userId, ledgerId: data.ledgerId, database, machines: state.machines });
        updateUserInfo();
        showPendingGRNsSection();
        return true;
      }
      throw new Error(data.error || 'Login failed');
    } catch (err) {
      showError(err.message, elements.loginError);
      return false;
    } finally {
      hideLoading();
    }
  }

  function updateUserInfo() {
    if (elements.userInfo) {
      elements.userInfo.textContent = state.currentUsername + ' (' + state.selectedDatabase + ')';
      elements.userInfo.classList.remove('hidden');
    }
    if (elements.logoutBtn) elements.logoutBtn.classList.remove('hidden');
    if (elements.dashboardBtn) elements.dashboardBtn.classList.remove('hidden');
    if (elements.btnAddParameter) elements.btnAddParameter.classList.remove('hidden');
    if (elements.headerSearchAuditedWrap) elements.headerSearchAuditedWrap.classList.remove('hidden');
  }

  function logout() {
    state.currentUsername = null;
    state.currentUserId = null;
    state.currentLedgerId = null;
    state.selectedDatabase = null;
    state.machines = [];
    resetDashboardState();
    if (elements.userInfo) elements.userInfo.classList.add('hidden');
    if (elements.logoutBtn) elements.logoutBtn.classList.add('hidden');
    if (elements.dashboardBtn) elements.dashboardBtn.classList.add('hidden');
    if (elements.btnAddParameter) elements.btnAddParameter.classList.add('hidden');
    if (elements.headerSearchAuditedWrap) elements.headerSearchAuditedWrap.classList.add('hidden');
    closeDashboardModal();
    clearSession();
    showSection(elements.loginSection, 'login');
  }

  async function fetchPendingGRNs() {
    const data = await apiRequest('raw-qc/grn-pending', {
      method: 'POST',
      body: JSON.stringify({ database: state.selectedDatabase }),
    });
    if (data.status === true) return data.data || [];
    throw new Error(data.error || 'Failed to fetch pending GRNs');
  }

  function renderPendingGRNs(rows) {
    const list = elements.runningProcessesList;
    const none = elements.noRunningProcesses;
    const countEl = elements.runningProcessesCount;
    if (countEl) countEl.textContent = rows.length;

    if (rows.length === 0) {
      if (list) list.classList.add('hidden');
      if (none) none.classList.remove('hidden');
      return;
    }
    if (list) list.classList.remove('hidden');
    if (none) none.classList.add('hidden');

    const columns = [
      { key: 'VoucherDate', label: 'GRN Date' },
      { key: 'VoucherNo', label: 'GRN Num' },
      { key: 'Vendor', label: 'Vendor' },
      { key: 'ItemName', label: 'Item name' },
      { key: 'ItemType', label: 'Item Category' },
      { key: 'ReceiptQuantity', label: 'Qty Received' },
      { key: '_action', label: '' },
    ];

    let tableHtml = '<div class="table-scroll"><table class="pending-grn-table"><thead><tr>';
    columns.forEach(function(c) {
      tableHtml += '<th>' + escapeHtml(c.label) + '</th>';
    });
    tableHtml += '</tr></thead><tbody>';

    rows.forEach(function(grn, idx) {
      const voucherDate = grn.VoucherDate != null ? formatDateForDisplay(grn.VoucherDate) : '-';
      const voucherNo = grn.VoucherNo ?? grn.voucherNo ?? '-';
      const vendor = grn.Vendor ?? grn.Manufacturer ?? grn.vendor ?? grn.manufacturer ?? '-';
      const itemName = grn.ItemName ?? grn.itemName ?? '-';
      const itemType = grn.ItemType ?? grn.itemType ?? '-';
      const qty = grn.ReceiptQuantity != null && grn.ReceiptQuantity !== '' ? formatTableCellValue(grn.ReceiptQuantity) : '-';
      tableHtml += '<tr>';
      tableHtml += '<td>' + escapeHtml(voucherDate) + '</td>';
      tableHtml += '<td>' + escapeHtml(voucherNo) + '</td>';
      tableHtml += '<td>' + escapeHtml(vendor) + '</td>';
      tableHtml += '<td>' + escapeHtml(itemName) + '</td>';
      tableHtml += '<td>' + escapeHtml(itemType) + '</td>';
      tableHtml += '<td>' + escapeHtml(qty) + '</td>';
      tableHtml += '<td class="col-action"><button type="button" class="btn-start-audit small" data-grn-index="' + idx + '">Start Audit</button></td>';
      tableHtml += '</tr>';
    });

    tableHtml += '</tbody></table></div>';
    list.innerHTML = tableHtml;

    list.querySelectorAll('.btn-start-audit').forEach(function(btn) {
      btn.addEventListener('click', function() {
        const idx = parseInt(btn.getAttribute('data-grn-index'), 10);
        handleStartAudit(rows[idx]);
      });
    });
  }

  async function fetchInspectionParameters(transactionId, transactionDetailId) {
    const data = await apiRequest('raw-qc/inspection-parameters', {
      method: 'POST',
      body: JSON.stringify({
        database: state.selectedDatabase,
        transactionId: transactionId,
        transactionDetailId: transactionDetailId,
      }),
    });
    if (data.status === true) return data;
    throw new Error(data.error || 'Failed to fetch parameters');
  }

  function generateInspectionForm(parameters) {
    if (!elements.inspectionFields) return;
    elements.inspectionFields.innerHTML = '';
    (parameters || []).forEach(function(p, i) {
      const name = p.parameter ?? p.Parameter ?? '';
      const fieldType = (p.type ?? p.Type ?? 'Text').toString().toLowerCase();
      const standardVal = p.standardValue ?? p.standard ?? null;
      const targetVal = p.targetValue ?? null;
      const paramValue = p.value ?? p.Value ?? null;
      const id = 'field-' + i;
      const wrap = document.createElement('div');
      wrap.className = 'inspection-field';
      const label = document.createElement('label');
      label.setAttribute('for', id);
      const typeLabel = fieldType === 'tolerance' ? 'Tolerance' : (fieldType === 'dropdown' || fieldType === 'combo' ? 'Dropdown' : 'Value');
      let valueText = '';
      if (paramValue != null && paramValue !== '') valueText = String(paramValue).trim();
      if ((fieldType === 'dropdown' || fieldType === 'combo') && !valueText && p.options && p.options.length) valueText = p.options.join(', ');
      if ((fieldType === 'dropdown' || fieldType === 'combo') && !valueText && (p.value ?? p.Value)) valueText = String(p.value ?? p.Value).replace(/[,|/]/g, ', ');
      const targetText = targetVal != null && targetVal !== '' ? 'Target: ' + String(targetVal).trim() : '';
      const parts = [typeLabel + (valueText ? ': ' + valueText : ''), targetText].filter(Boolean);
      const hintHtml = parts.length ? ' <span class="param-meta">(' + escapeHtml(parts.join(' | ')) + ')</span>' : '';
      label.innerHTML = escapeHtml(name) + hintHtml + ' <span class="required-indicator">*</span>';
      let input;
      if (fieldType === 'combo' || fieldType === 'dropdown') {
        input = document.createElement('select');
        input.id = id;
        input.name = 'param_' + i;
        input.required = true;
        input.className = 'form-select';
        const opt0 = document.createElement('option');
        opt0.value = '';
        opt0.textContent = '-- Select --';
        opt0.disabled = true;
        opt0.selected = true;
        input.appendChild(opt0);
        const opts = p.options || ((p.value ?? p.Value) != null && (p.value ?? p.Value) !== '' ? String(p.value ?? p.Value).split(/[,|/]/).map(function(s) { return s.trim(); }).filter(Boolean) : []);
        opts.forEach(function(o) {
          const opt = document.createElement('option');
          opt.value = o;
          opt.textContent = o;
          input.appendChild(opt);
        });
      } else {
        input = document.createElement('input');
        input.type = 'text';
        input.id = id;
        input.name = 'param_' + i;
        input.required = true;
        input.className = 'form-input';
        input.placeholder = 'Enter ' + name;
      }
      input.dataset.parameterName = name;
      input.dataset.parameterId = (p.id != null ? p.id : '') + '';
      input.dataset.standardValue = (standardVal != null ? standardVal : '') + '';
      input.dataset.parameterOrder = (p.parameterOrder != null ? p.parameterOrder : i + 1) + '';
      input.dataset.paramType = fieldType;
      input.dataset.toleranceValue = (paramValue != null && paramValue !== '') ? String(paramValue).trim() : '';
      input.dataset.targetValue = (targetVal != null && targetVal !== '') ? String(targetVal).trim() : '';
      const inputWrap = document.createElement('div');
      inputWrap.className = 'inspection-input-wrap';
      const indicator = document.createElement('span');
      indicator.className = 'validation-indicator';
      indicator.setAttribute('aria-live', 'polite');
      inputWrap.appendChild(input);
      inputWrap.appendChild(indicator);
      wrap.appendChild(label);
      wrap.appendChild(inputWrap);
      elements.inspectionFields.appendChild(wrap);
      input.addEventListener('input', function() { updateValidationIndicator(input); });
      input.addEventListener('change', function() { updateValidationIndicator(input); });
    });
  }

  async function handleStartAudit(grn) {
    const transactionId = grn.TransactionID ?? grn.transactionID;
    const transactionDetailId = grn.TransactionDetailID ?? grn.transactionDetailID;
    state.currentAuditGRN = grn;
    showLoading();
    try {
      const result = await fetchInspectionParameters(transactionId, transactionDetailId);
      hideLoading();
      const params = result.data || [];
      state.currentInspectionParameters = params;
      if (elements.auditVoucherNo) elements.auditVoucherNo.textContent = grn.VoucherNo ?? grn.voucherNo ?? '-';
      if (elements.auditVoucherDate) elements.auditVoucherDate.textContent = grn.VoucherDate != null ? formatDateForDisplay(grn.VoucherDate) : '-';
      if (elements.auditManufacturer) elements.auditManufacturer.textContent = grn.Vendor ?? grn.Manufacturer ?? grn.vendor ?? grn.manufacturer ?? '-';
      if (elements.auditItemType) elements.auditItemType.textContent = grn.ItemType ?? grn.itemType ?? '-';
      generateInspectionForm(params);
      showSection(elements.auditFormSection, 'audit-form');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      hideLoading();
      alert('Error loading parameters: ' + err.message);
    }
  }

  async function saveInspection(payload) {
    const data = await apiRequest('raw-qc/save-inspection', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    if (data.status === true) return data;
    throw new Error(data.error || 'Failed to save inspection');
  }

  if (elements.inspectionForm) {
    elements.inspectionForm.addEventListener('submit', async function(e) {
      e.preventDefault();
      const grn = state.currentAuditGRN;
      if (!grn) {
        alert('No GRN selected.');
        return;
      }
      const formData = new FormData(elements.inspectionForm);
      const items = [];
      elements.inspectionFields.querySelectorAll('[data-parameter-name]').forEach(function(input) {
        const parameterName = input.dataset.parameterName || '';
        let parameterId = input.dataset.parameterId ? parseInt(input.dataset.parameterId, 10) : null;
        if (Number.isNaN(parameterId)) parameterId = null;
        const standardValue = input.dataset.standardValue || null;
        const actualValue = formData.get(input.name) ?? '';
        const parameterOrder = input.dataset.parameterOrder ? parseInt(input.dataset.parameterOrder, 10) : 0;
        items.push({
          parameterName: parameterName,
          parameterId: parameterId,
          standardValue: standardValue || null,
          actualValue: String(actualValue).trim(),
          unit: null,
          parameterOrder: Number.isNaN(parameterOrder) ? items.length + 1 : parameterOrder,
        });
      });
      showLoading();
      try {
        const voucherDate = grn.VoucherDate;
        const dateVal = voucherDate instanceof Date ? voucherDate : (voucherDate ? new Date(voucherDate) : new Date());
        const saveResult = await saveInspection({
          database: state.selectedDatabase,
          userId: state.currentUserId,
          transactionId: grn.TransactionID ?? grn.transactionID,
          transactionDetailId: grn.TransactionDetailID ?? grn.transactionDetailID,
          voucherNo: grn.VoucherNo ?? grn.voucherNo,
          voucherDate: dateVal.toISOString().slice(0, 10),
          items: items,
        });
        hideLoading();
        alert('Audit submitted successfully.\n\nVoucher: ' + (saveResult.voucherNumber || grn.VoucherNo || ''));
        showPendingGRNsSection();
      } catch (err) {
        hideLoading();
        alert('Failed to save: ' + err.message);
      }
    });
  }

  if (elements.btnBackToProcesses) {
    elements.btnBackToProcesses.addEventListener('click', showPendingGRNsSection);
  }
  if (elements.btnCancelAudit) {
    elements.btnCancelAudit.addEventListener('click', function() {
      if (confirm('Cancel this audit? Entered data will be lost.')) showPendingGRNsSection();
    });
  }

  async function showPendingGRNsSection() {
    closeDashboardModal();
    showSection(elements.runningProcessesSection, 'pending-grns');
    showLoading();
    try {
      const rows = await fetchPendingGRNs();
      state.pendingGRNsFull = rows || [];
      applyPendingGrnFilter();
    } catch (err) {
      alert('Error loading pending GRNs: ' + err.message);
      logout();
    } finally {
      hideLoading();
    }
  }

  function getFilteredPendingGrns() {
    const query = (elements.pendingGrnFilterInput && elements.pendingGrnFilterInput.value) ? elements.pendingGrnFilterInput.value.trim().toLowerCase() : '';
    const full = state.pendingGRNsFull || [];
    if (!query) {
      return full;
    }
    return full.filter(function(grn) {
      const voucherNo = String(grn.VoucherNo ?? grn.voucherNo ?? '').toLowerCase();
      const vendor = String(grn.Vendor ?? grn.Manufacturer ?? grn.vendor ?? grn.manufacturer ?? '').toLowerCase();
      const itemType = String(grn.ItemType ?? grn.itemType ?? '').toLowerCase();
      const itemName = String(grn.ItemName ?? grn.itemName ?? '').toLowerCase();
      const tid = String(grn.TransactionID ?? grn.transactionID ?? '');
      const voucherDate = grn.VoucherDate != null ? formatDateForDisplay(grn.VoucherDate).toLowerCase() : '';
      const qty = String(grn.ReceiptQuantity ?? '').toLowerCase();
      return voucherNo.indexOf(query) !== -1 ||
        vendor.indexOf(query) !== -1 ||
        itemType.indexOf(query) !== -1 ||
        itemName.indexOf(query) !== -1 ||
        tid.indexOf(query) !== -1 ||
        voucherDate.indexOf(query) !== -1 ||
        qty.indexOf(query) !== -1;
    });
  }

  function applyPendingGrnFilter() {
    const filtered = getFilteredPendingGrns();
    renderPendingGRNs(filtered);
  }

  function exportPendingGrnToExcel() {
    const rows = getFilteredPendingGrns();
    if (!rows || rows.length === 0) {
      alert('No pending GRN rows to export.');
      return;
    }
    const columns = [
      { key: 'VoucherDate', label: 'GRN Date' },
      { key: 'VoucherNo', label: 'GRN Num' },
      { key: 'Vendor', label: 'Vendor' },
      { key: 'ItemName', label: 'Item name' },
      { key: 'ItemType', label: 'Item Category' },
      { key: 'ReceiptQuantity', label: 'Qty Received' },
      { key: 'TransactionID', label: 'Transaction ID' },
      { key: 'TransactionDetailID', label: 'Transaction Detail ID' },
    ];
    const headers = columns.map(function(c) { return c.label; });
    const dataRows = rows.map(function(row) {
      return columns.map(function(col) {
        let val = row[col.key] ?? row[col.key.toLowerCase()];
        if (col.key === 'VoucherDate') val = val != null ? formatDateForDisplay(val) : '';
        return val == null ? '' : String(val);
      });
    });
    downloadExcelReport('PENDING GRNs', headers, dataRows, 'pending-grn-' + (new Date().toISOString().slice(0, 10)) + '.xls');
  }

  async function fetchGRNEntries(searchValue) {
    const body = { database: state.selectedDatabase };
    const num = parseInt(searchValue, 10);
    if (!Number.isNaN(num) && String(num) === String(searchValue).trim()) {
      body.transactionId = num;
    } else {
      body.voucherNo = String(searchValue).trim();
    }
    const data = await apiRequest('raw-qc/reports/grn-entries', {
      method: 'POST',
      body: JSON.stringify(body),
    });
    if (data.status === true) return data;
    throw new Error(data.error || 'Failed to fetch entries');
  }

  const JOB_CARD_COLUMNS = [
    { key: 'VoucherNo', label: 'Voucher number' },
    { key: 'TransactionDetailID', label: 'Transaction Detail ID' },
    { key: 'AuditDateTime', label: 'Audit date time' },
    { key: 'VoucherDate', label: 'Voucher date' },
    { key: 'ParameterName', label: 'Parameter name(s)' },
    { key: 'StandardValue', label: 'Standard value' },
    { key: 'ActualValue', label: 'Actual value' },
    { key: 'ValidationStatus', label: 'Validation status' },
  ];

  const JOB_CARD_TOGGLE_SVG = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" width="16" height="16" aria-hidden="true"><path d="M8.59 16.59L13.17 12 8.59 7.41 10 6l6 6-6 6z"/></svg>';

  function getJobCardField(row, key) {
    if (!row || !key) return undefined;
    const lowerKey = key.replace(/([A-Z])/g, function(m) { return m.toLowerCase(); });
    return row[key] ?? row[lowerKey];
  }

  function formatJobCardCellDisplay(row, key) {
    const val = getJobCardField(row, key);
    if (key === 'AuditDateTime' && (val instanceof Date || (typeof val === 'string' && /^\d{4}-\d{2}-\d{2}/.test(val)))) {
      return formatDateTimeForDisplay(val);
    }
    if (key === 'VoucherDate' && (val instanceof Date || (typeof val === 'string' && /^\d{4}-\d{2}-\d{2}/.test(val)))) {
      return formatDateForDisplay(val);
    }
    if (key === 'TransactionDetailID') {
      return val != null && val !== '' ? String(val) : '-';
    }
    return formatTableCellValue(val);
  }

  function groupJobCardRowsByTransactionDetailId(rows) {
    const groups = [];
    const indexByKey = {};
    (rows || []).forEach(function(row) {
      const id = getJobCardField(row, 'TransactionDetailID');
      const key = id != null && String(id).trim() !== '' ? String(id) : '__ungrouped_' + groups.length;
      if (indexByKey[key] == null) {
        indexByKey[key] = groups.length;
        groups.push({ key: key, rows: [] });
      }
      groups[indexByKey[key]].rows.push(row);
    });
    return groups;
  }

  function summarizeJobCardValidation(rows) {
    let ok = 0;
    let notOk = 0;
    let na = 0;
    let other = 0;
    (rows || []).forEach(function(row) {
      const raw = getJobCardField(row, 'ValidationStatus');
      const s = raw != null ? String(raw).trim() : '';
      const n = s.toLowerCase().replace(/\s+/g, '');
      if (n === 'ok') ok += 1;
      else if (n === 'notok') notOk += 1;
      else if (n === 'na' || n === '' || n === '-') na += 1;
      else other += 1;
    });
    const parts = [];
    if (ok) parts.push(ok + ' Ok');
    if (notOk) parts.push(notOk + ' Not Ok');
    if (na) parts.push(na + ' NA');
    if (other) parts.push(other + ' other');
    return parts.join(', ') || '-';
  }

  function renderJobCardDetailCells(row) {
    return JOB_CARD_COLUMNS.map(function(col) {
      return '<td>' + escapeHtml(formatJobCardCellDisplay(row, col.key)) + '</td>';
    }).join('');
  }

  function renderJobCardGroupCells(groupRows) {
    const first = groupRows[0] || {};
    const paramLabel = groupRows.length + (groupRows.length === 1 ? ' parameter' : ' parameters');
    const validationSummary = summarizeJobCardValidation(groupRows);
    return JOB_CARD_COLUMNS.map(function(col) {
      let display;
      if (col.key === 'ParameterName') display = paramLabel;
      else if (col.key === 'StandardValue' || col.key === 'ActualValue') display = '-';
      else if (col.key === 'ValidationStatus') display = validationSummary;
      else display = formatJobCardCellDisplay(first, col.key);
      const extraClass = col.key === 'ParameterName' ? ' class="job-card-group-params"' : '';
      return '<td' + extraClass + '>' + escapeHtml(display) + '</td>';
    }).join('');
  }

  function renderJobCardModal(data, details, searchLabel) {
    const titleEl = elements.jobCardResultsModalTitle;
    const emptyEl = elements.jobCardModalEmpty;
    const wrapEl = elements.jobCardModalTableWrap;
    const headEl = elements.jobCardModalTableHead;
    const bodyEl = elements.jobCardModalTableBody;
    if (titleEl) titleEl.textContent = 'QC entries for ' + (searchLabel || 'GRN');
    const rows = data || [];
    if (rows.length === 0) {
      if (emptyEl) emptyEl.classList.remove('hidden');
      if (wrapEl) wrapEl.classList.add('hidden');
      return;
    }
    if (emptyEl) emptyEl.classList.add('hidden');
    if (wrapEl) wrapEl.classList.remove('hidden');
    const groups = groupJobCardRowsByTransactionDetailId(rows);
    headEl.innerHTML = '<tr><th class="job-card-toggle-col" aria-label="Expand"></th>' +
      JOB_CARD_COLUMNS.map(function(c) { return '<th>' + escapeHtml(c.label) + '</th>'; }).join('') + '</tr>';
    bodyEl.innerHTML = groups.map(function(group) {
      const keyAttr = escapeHtml(group.key);
      const groupHtml = '<tr class="job-card-group-row" data-group-key="' + keyAttr + '" aria-expanded="false">' +
        '<td class="job-card-toggle-cell">' +
          '<button type="button" class="job-card-group-toggle" aria-expanded="false" aria-label="Expand QC parameters">' +
            JOB_CARD_TOGGLE_SVG +
          '</button>' +
        '</td>' +
        renderJobCardGroupCells(group.rows) +
        '</tr>';
      const childHtml = group.rows.map(function(row) {
        return '<tr class="job-card-child-row hidden" data-group-key="' + keyAttr + '">' +
          '<td class="job-card-toggle-cell"></td>' +
          renderJobCardDetailCells(row) +
          '</tr>';
      }).join('');
      return groupHtml + childHtml;
    }).join('');
  }

  function toggleJobCardGroup(groupRow) {
    if (!groupRow) return;
    const bodyEl = elements.jobCardModalTableBody;
    if (!bodyEl || !bodyEl.contains(groupRow)) return;
    const key = groupRow.getAttribute('data-group-key');
    if (!key) return;
    const expand = groupRow.getAttribute('aria-expanded') !== 'true';
    groupRow.setAttribute('aria-expanded', expand ? 'true' : 'false');
    groupRow.classList.toggle('is-expanded', expand);
    const btn = groupRow.querySelector('.job-card-group-toggle');
    if (btn) {
      btn.setAttribute('aria-expanded', expand ? 'true' : 'false');
      btn.setAttribute('aria-label', expand ? 'Collapse QC parameters' : 'Expand QC parameters');
    }
    const children = bodyEl.querySelectorAll('tr.job-card-child-row');
    for (let i = 0; i < children.length; i++) {
      if (children[i].getAttribute('data-group-key') === key) {
        children[i].classList.toggle('hidden', !expand);
      }
    }
  }

  function openJobCardResultsModal() {
    if (elements.jobCardResultsModal) elements.jobCardResultsModal.classList.remove('hidden');
  }

  function closeJobCardResultsModal() {
    if (elements.jobCardResultsModal) elements.jobCardResultsModal.classList.add('hidden');
  }

  const EXPORT_COMPANY_NAME = 'CDC PRINTERS PVT. LTD.';
  const EXPORT_COMPANY_ADDRESS = '45, RADHANATH CHOWDHURY ROAD, TANGRA INDUSTRIAL ESTATE-II, KOLKATA-700015';

  function escapeXml(v) {
    return String(v == null ? '' : v)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function excelStringCell(value, styleId) {
    return '<Cell ss:StyleID="' + styleId + '"><Data ss:Type="String">' + escapeXml(value) + '</Data></Cell>';
  }

  function buildExcelXml(reportName, headers, dataRows) {
    const colCount = Math.max((headers || []).length, 1);
    const mergeAcross = colCount - 1;
    const headerCells = (headers || []).map(function(label) {
      return excelStringCell(label, 'ColHeader');
    }).join('');
    const bodyXml = (dataRows || []).map(function(row) {
      const cells = [];
      for (let i = 0; i < colCount; i++) {
        cells.push(excelStringCell(row && row[i] != null ? row[i] : '', 'Data'));
      }
      return '<Row>' + cells.join('') + '</Row>';
    }).join('');
    const columnsXml = (headers || []).map(function() {
      return '<Column ss:AutoFitWidth="1" ss:Width="90"/>';
    }).join('');
    return '<?xml version="1.0"?>\n' +
      '<?mso-application progid="Excel.Sheet"?>\n' +
      '<Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet"\n' +
      ' xmlns:o="urn:schemas-microsoft-com:office:office"\n' +
      ' xmlns:x="urn:schemas-microsoft-com:office:excel"\n' +
      ' xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet">\n' +
      '<Styles>\n' +
      '<Style ss:ID="Company"><Font ss:Bold="1" ss:Size="14" ss:Color="#000000"/><Alignment ss:Vertical="Center"/></Style>\n' +
      '<Style ss:ID="Address"><Font ss:Bold="1" ss:Size="10" ss:Color="#000000"/><Alignment ss:Vertical="Center"/></Style>\n' +
      '<Style ss:ID="Report"><Font ss:Bold="1" ss:Size="12" ss:Color="#000000"/><Alignment ss:Vertical="Center"/></Style>\n' +
      '<Style ss:ID="ColHeader"><Font ss:Bold="1" ss:Size="10" ss:Color="#000000"/><Alignment ss:WrapText="1" ss:Vertical="Center"/><Borders>' +
      '<Border ss:Position="Bottom" ss:LineStyle="Continuous" ss:Weight="1"/>' +
      '<Border ss:Position="Left" ss:LineStyle="Continuous" ss:Weight="1"/>' +
      '<Border ss:Position="Right" ss:LineStyle="Continuous" ss:Weight="1"/>' +
      '<Border ss:Position="Top" ss:LineStyle="Continuous" ss:Weight="1"/>' +
      '</Borders></Style>\n' +
      '<Style ss:ID="Data"><Alignment ss:Vertical="Center"/><Borders>' +
      '<Border ss:Position="Bottom" ss:LineStyle="Continuous" ss:Weight="1"/>' +
      '<Border ss:Position="Left" ss:LineStyle="Continuous" ss:Weight="1"/>' +
      '<Border ss:Position="Right" ss:LineStyle="Continuous" ss:Weight="1"/>' +
      '<Border ss:Position="Top" ss:LineStyle="Continuous" ss:Weight="1"/>' +
      '</Borders></Style>\n' +
      '</Styles>\n' +
      '<Worksheet ss:Name="Report">\n' +
      '<Table>\n' +
      columnsXml +
      '<Row ss:Height="20"><Cell ss:MergeAcross="' + mergeAcross + '" ss:StyleID="Company"><Data ss:Type="String">' + escapeXml(EXPORT_COMPANY_NAME) + '</Data></Cell></Row>\n' +
      '<Row ss:Height="16"><Cell ss:MergeAcross="' + mergeAcross + '" ss:StyleID="Address"><Data ss:Type="String">' + escapeXml(EXPORT_COMPANY_ADDRESS) + '</Data></Cell></Row>\n' +
      '<Row ss:Height="18"><Cell ss:MergeAcross="' + mergeAcross + '" ss:StyleID="Report"><Data ss:Type="String">' + escapeXml(reportName) + '</Data></Cell></Row>\n' +
      '<Row ss:Height="24">' + headerCells + '</Row>\n' +
      bodyXml +
      '</Table>\n' +
      '<WorksheetOptions xmlns="urn:schemas-microsoft-com:office:excel"><Print><ValidPrinterInfo/></Print></WorksheetOptions>\n' +
      '</Worksheet>\n' +
      '</Workbook>';
  }

  function downloadExcelReport(reportName, headers, dataRows, filename) {
    const xml = buildExcelXml(reportName, headers, dataRows);
    const blob = new Blob(['\ufeff' + xml], { type: 'application/vnd.ms-excel' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  }

  function exportJobCardToExcel() {
    const rows = state.jobCardResultsData || [];
    if (rows.length === 0) {
      alert('No data to export.');
      return;
    }
    const columns = [
      { key: 'VoucherNo', label: 'Voucher number' },
      { key: 'TransactionDetailID', label: 'Transaction Detail ID' },
      { key: 'AuditDateTime', label: 'Audit date time' },
      { key: 'VoucherDate', label: 'Voucher date' },
      { key: 'ParameterName', label: 'Parameter name(s)' },
      { key: 'StandardValue', label: 'Standard value' },
      { key: 'ActualValue', label: 'Actual value' },
      { key: 'ValidationStatus', label: 'Validation status' },
    ];
    const lowerKeys = {};
    columns.forEach(function(c) {
      lowerKeys[c.key] = c.key.replace(/([A-Z])/g, function(m) { return m.toLowerCase(); });
    });
    const headers = columns.map(function(c) { return c.label; });
    const dataRows = rows.map(function(row) {
      return columns.map(function(col) {
        const key = col.key;
        const lk = lowerKeys[key];
        let val = row[key] ?? row[lk];
        if (key === 'AuditDateTime' && val != null) val = formatDateTimeForDisplay(val);
        else if (key === 'VoucherDate' && val != null) val = formatDateForDisplay(val);
        else if (key === 'TransactionDetailID' && val != null) val = String(val);
        return val == null ? '' : String(val);
      });
    });
    const searchLabel = (elements.searchAuditedGrnInput && elements.searchAuditedGrnInput.value)
      ? elements.searchAuditedGrnInput.value.trim()
      : '';
    const reportName = searchLabel ? 'QC ENTRIES FOR ' + searchLabel : 'QC ENTRIES';
    downloadExcelReport(reportName, headers, dataRows, 'qc-entries-' + (new Date().toISOString().slice(0, 10)) + '.xls');
  }

  async function handleJobCardSearch() {
    const val = (elements.searchAuditedGrnInput && elements.searchAuditedGrnInput.value) ? elements.searchAuditedGrnInput.value.trim() : '';
    if (elements.searchAuditedGrnError) elements.searchAuditedGrnError.textContent = '';
    if (!val) {
      if (elements.searchAuditedGrnError) elements.searchAuditedGrnError.textContent = 'Enter Voucher No or Transaction ID.';
      return;
    }
    if (!state.selectedDatabase) {
      if (elements.searchAuditedGrnError) elements.searchAuditedGrnError.textContent = 'Please log in first (database is required for search).';
      return;
    }
    showLoading();
    try {
      const result = await fetchGRNEntries(val);
      state.jobCardResultsData = result.data || [];
      renderJobCardModal(state.jobCardResultsData, result.details || [], val);
      openJobCardResultsModal();
    } catch (err) {
      if (elements.searchAuditedGrnError) elements.searchAuditedGrnError.textContent = err.message || 'Search failed';
    } finally {
      hideLoading();
    }
  }

  if (elements.btnSearchAuditedGrn) elements.btnSearchAuditedGrn.addEventListener('click', handleJobCardSearch);
  if (elements.searchAuditedGrnInput) {
    elements.searchAuditedGrnInput.addEventListener('keydown', function(ev) {
      if (ev.key === 'Enter') { ev.preventDefault(); handleJobCardSearch(); }
    });
  }
  if (elements.pendingGrnFilterInput) {
    elements.pendingGrnFilterInput.addEventListener('input', applyPendingGrnFilter);
    elements.pendingGrnFilterInput.addEventListener('keydown', function(ev) {
      if (ev.key === 'Enter') ev.preventDefault();
    });
  }
  if (elements.btnExportPendingGrn) elements.btnExportPendingGrn.addEventListener('click', exportPendingGrnToExcel);
  if (elements.btnJobCardResultsClose) elements.btnJobCardResultsClose.addEventListener('click', closeJobCardResultsModal);
  if (elements.btnJobCardResultsDone) elements.btnJobCardResultsDone.addEventListener('click', closeJobCardResultsModal);
  if (elements.btnJobCardExportExcel) elements.btnJobCardExportExcel.addEventListener('click', exportJobCardToExcel);
  if (elements.jobCardModalTableBody) {
    elements.jobCardModalTableBody.addEventListener('click', function(ev) {
      const groupRow = ev.target.closest('tr.job-card-group-row');
      if (!groupRow) return;
      toggleJobCardGroup(groupRow);
    });
  }

  async function fetchInspectorPerformance(startDate, endDate) {
    const data = await apiRequest('raw-qc/reports/inspector-performance', {
      method: 'POST',
      body: JSON.stringify({
        database: state.selectedDatabase,
        startDate: startDate,
        endDate: endDate,
      }),
    });
    if (data.status === true) return data.data || [];
    throw new Error(data.error || 'Failed to fetch report');
  }

  async function fetchAuditDetail(startDate, endDate, userId) {
    const data = await apiRequest('raw-qc/reports/audit-detail', {
      method: 'POST',
      body: JSON.stringify({
        database: state.selectedDatabase,
        startDate: startDate,
        endDate: endDate,
        userId: userId,
      }),
    });
    if (data.status === true) return data.data || [];
    throw new Error(data.error || 'Failed to fetch detail');
  }

  function populateDashboardFilterOptions(rows) {
    if (!elements.dashboardPersonFilter) return;
    const names = [];
    (rows || []).forEach(function(r) {
      const n = getRowUserName(r);
      if (n && names.indexOf(n) === -1) names.push(n);
    });
    names.sort(function(a, b) { return a.localeCompare(b, undefined, { sensitivity: 'base' }); });
    elements.dashboardPersonFilter.innerHTML = '<option value="">All QC Persons</option>' +
      names.map(function(n) { return '<option value="' + escapeHtml(n) + '">' + escapeHtml(n) + '</option>'; }).join('');
  }

  function renderDashboardTable(rows) {
    if (!elements.dashboardTableContainer || !elements.dashboardTableHead || !elements.dashboardTableBody) return;
    if (!rows || rows.length === 0) {
      elements.dashboardTableContainer.classList.add('hidden');
      if (elements.dashboardEmptyState) elements.dashboardEmptyState.classList.remove('hidden');
      return;
    }
    if (elements.dashboardEmptyState) elements.dashboardEmptyState.classList.add('hidden');
    elements.dashboardTableContainer.classList.remove('hidden');
    const excluded = new Set(['userid', 'user_id']);
    const columns = [];
    rows.forEach(function(row) {
      Object.keys(row || {}).forEach(function(k) {
        if (columns.indexOf(k) === -1 && !excluded.has(k.toLowerCase())) columns.push(k);
      });
    });
    elements.dashboardTableHead.innerHTML = '<tr>' + columns.map(function(c) { return '<th>' + escapeHtml(humanizeKey(c)) + '</th>'; }).join('') + '</tr>';
    elements.dashboardTableBody.innerHTML = rows.map(function(row, rowIdx) {
      return '<tr>' + columns.map(function(col) {
        const val = formatTableCellValue(row[col]);
        if (isEntryCountColumn(col)) {
          return '<td><button type="button" class="entry-count-link" data-row-index="' + rowIdx + '">' + escapeHtml(val) + '</button></td>';
        }
        return '<td>' + escapeHtml(val) + '</td>';
      }).join('') + '</tr>';
    }).join('');
  }

  function applyDashboardFilter() {
    const sel = (elements.dashboardPersonFilter && elements.dashboardPersonFilter.value) || '';
    const data = state.dashboard.data || [];
    if (data.length === 0) {
      renderDashboardTable([]);
      return;
    }
    let filtered = data;
    if (sel) {
      const lower = sel.toLowerCase();
      filtered = data.filter(function(row) { return String(getRowUserName(row) || '').toLowerCase() === lower; });
    }
    state.dashboard.filteredData = filtered;
    renderDashboardTable(filtered);
  }

  function renderAuditDetailModal(rows, title) {
    const titleEl = elements.dashboardAuditDetailModalTitle;
    const emptyEl = elements.dashboardAuditDetailEmpty;
    const wrapEl = elements.dashboardAuditDetailTableWrap;
    const headEl = elements.dashboardAuditDetailTableHead;
    const bodyEl = elements.dashboardAuditDetailTableBody;
    if (titleEl) titleEl.textContent = title || 'Audit detail';
    if (!rows || rows.length === 0) {
      if (emptyEl) emptyEl.classList.remove('hidden');
      if (wrapEl) wrapEl.classList.add('hidden');
      return;
    }
    if (emptyEl) emptyEl.classList.add('hidden');
    if (wrapEl) wrapEl.classList.remove('hidden');
    const columns = [];
    rows.forEach(function(r) { Object.keys(r || {}).forEach(function(k) { if (columns.indexOf(k) === -1) columns.push(k); }); });
    headEl.innerHTML = '<tr>' + columns.map(function(c) { return '<th>' + escapeHtml(humanizeKey(c)) + '</th>'; }).join('') + '</tr>';
    bodyEl.innerHTML = rows.map(function(row) {
      return '<tr>' + columns.map(function(c) { return '<td>' + escapeHtml(formatTableCellValue(row[c])) + '</td>'; }).join('') + '</tr>';
    }).join('');
  }

  function openAuditDetailModal() {
    if (elements.dashboardAuditDetailModal) elements.dashboardAuditDetailModal.classList.remove('hidden');
  }

  function closeAuditDetailModal() {
    if (elements.dashboardAuditDetailModal) elements.dashboardAuditDetailModal.classList.add('hidden');
  }

  async function loadDashboardData(startDate, endDate) {
    showLoading();
    try {
      const rows = await fetchInspectorPerformance(startDate, endDate);
      state.dashboard.startDate = startDate;
      state.dashboard.endDate = endDate;
      state.dashboard.data = rows;
      state.dashboard.filteredData = rows;
      populateDashboardFilterOptions(rows);
      updateDashboardDateRangeLabel();
      renderDashboardTable(rows);
      closeDashboardModal();
      showSection(elements.dashboardSection, 'dashboard');
    } catch (err) {
      alert('Failed to load dashboard: ' + err.message);
    } finally {
      hideLoading();
    }
  }

  if (elements.dashboardBtn) {
    elements.dashboardBtn.addEventListener('click', function() {
      if (!state.currentUsername) { alert('Please log in first.'); return; }
      openDashboardModal();
    });
  }

  async function fetchItemTypes() {
    const data = await apiRequest('raw-qc/item-types', {
      method: 'POST',
      body: JSON.stringify({ database: state.selectedDatabase }),
    });
    if (data.status === true) return data.data || [];
    throw new Error(data.error || 'Failed to fetch item types');
  }

  function openAddParameterModal() {
    if (!elements.addParameterModal) return;
    if (elements.addParameterError) elements.addParameterError.textContent = '';
    if (elements.addParamItemType) elements.addParamItemType.innerHTML = '<option value="">Select item type</option>';
    const sections = elements.addParamSections ? elements.addParamSections.querySelectorAll('.param-section') : [];
    for (let i = 1; i < sections.length; i++) sections[i].remove();
    const first = elements.addParamSections && elements.addParamSections.querySelector('.param-section');
    if (first) {
      first.setAttribute('data-section-index', '1');
      const title = first.querySelector('.param-section-title');
      if (title) title.textContent = 'Parameter 1';
      first.querySelectorAll('.add-param-type').forEach(function(sel) { sel.value = ''; });
      first.querySelectorAll('.add-param-value-row-section').forEach(function(row) { row.classList.add('hidden'); });
      first.querySelectorAll('.add-param-value-tolerance-wrap').forEach(function(w) { w.classList.add('hidden'); });
      first.querySelectorAll('.add-param-value-dropdown-wrap').forEach(function(w) { w.classList.add('hidden'); });
      first.querySelectorAll('.add-param-value-tolerance').forEach(function(inp) { inp.value = ''; inp.required = false; });
      first.querySelectorAll('input[name="add-param-dropdown"]').forEach(function(cb) { cb.checked = false; });
    }
    showLoading();
    fetchItemTypes().then(function(rows) {
      rows.forEach(function(r) {
        const opt = document.createElement('option');
        opt.value = r.itemGroupId;
        opt.textContent = (r.itemType || '') + ' (Group ' + r.itemGroupId + ')';
        if (elements.addParamItemType) elements.addParamItemType.appendChild(opt);
      });
      elements.addParameterModal.classList.remove('hidden');
    }).catch(function(err) {
      alert('Failed to load item types: ' + err.message);
    }).finally(hideLoading);
  }

  function closeAddParameterModal() {
    if (elements.addParameterModal) elements.addParameterModal.classList.add('hidden');
  }

  function toggleParamSectionValueRow(sectionEl, typeVal) {
    if (!sectionEl) return;
    const valueRow = sectionEl.querySelector('.add-param-value-row-section');
    const toleranceWrap = sectionEl.querySelector('.add-param-value-tolerance-wrap');
    const dropdownWrap = sectionEl.querySelector('.add-param-value-dropdown-wrap');
    const toleranceInput = sectionEl.querySelector('.add-param-value-tolerance');
    if (valueRow) valueRow.classList.add('hidden');
    if (toleranceWrap) toleranceWrap.classList.add('hidden');
    if (dropdownWrap) dropdownWrap.classList.add('hidden');
    if (toleranceInput) toleranceInput.required = false;
    if (typeVal === 'tolerance') {
      if (valueRow) valueRow.classList.remove('hidden');
      if (toleranceWrap) toleranceWrap.classList.remove('hidden');
      if (toleranceInput) toleranceInput.required = true;
    } else if (typeVal === 'dropdown') {
      if (valueRow) valueRow.classList.remove('hidden');
      if (dropdownWrap) dropdownWrap.classList.remove('hidden');
    }
  }

  function getParamValueFromSection(sectionEl, typeVal) {
    if (typeVal === 'tolerance') {
      const inp = sectionEl.querySelector('.add-param-value-tolerance');
      const v = inp && inp.value;
      return (v !== '' && v != null) ? String(v).trim() : null;
    }
    if (typeVal === 'dropdown') {
      const checked = sectionEl.querySelectorAll('input[name="add-param-dropdown"]:checked');
      const vals = Array.prototype.map.call(checked, function(c) { return c.value; });
      return vals.length ? vals.join('/') : null;
    }
    return null;
  }

  if (elements.addParamSections) {
    elements.addParamSections.addEventListener('change', function(ev) {
      const typeSel = ev.target && ev.target.classList && ev.target.classList.contains('add-param-type');
      if (!typeSel) return;
      const section = ev.target.closest('.param-section');
      if (section) toggleParamSectionValueRow(section, ev.target.value || '');
    });
  }

  if (elements.btnAddParamSection) {
    elements.btnAddParamSection.addEventListener('click', function() {
      const first = elements.addParamSections && elements.addParamSections.querySelector('.param-section');
      if (!first) return;
      const sections = elements.addParamSections.querySelectorAll('.param-section');
      const nextIndex = sections.length + 1;
      const clone = first.cloneNode(true);
      clone.setAttribute('data-section-index', String(nextIndex));
      clone.querySelectorAll('.param-section-title').forEach(function(t) { t.textContent = 'Parameter ' + nextIndex; });
      clone.querySelectorAll('.add-param-type').forEach(function(sel) { sel.value = ''; });
      clone.querySelectorAll('.add-param-value-row-section').forEach(function(row) { row.classList.add('hidden'); });
      clone.querySelectorAll('.add-param-value-tolerance-wrap').forEach(function(w) { w.classList.add('hidden'); });
      clone.querySelectorAll('.add-param-value-dropdown-wrap').forEach(function(w) { w.classList.add('hidden'); });
      clone.querySelectorAll('.add-param-value-tolerance').forEach(function(inp) { inp.value = ''; inp.required = false; });
      clone.querySelectorAll('input[name="add-param-dropdown"]').forEach(function(cb) { cb.checked = false; });
      elements.addParamSections.appendChild(clone);
    });
  }

  if (elements.addParameterForm) {
    elements.addParameterForm.addEventListener('submit', async function(ev) {
      ev.preventDefault();
      if (elements.addParameterError) elements.addParameterError.textContent = '';
      const itemGroupId = elements.addParamItemType && elements.addParamItemType.value;
      if (!itemGroupId) {
        if (elements.addParameterError) elements.addParameterError.textContent = 'Select Item Type.';
        return;
      }
      const sections = elements.addParamSections ? elements.addParamSections.querySelectorAll('.param-section') : [];
      const toSave = [];
      for (let i = 0; i < sections.length; i++) {
        const section = sections[i];
        const paramSel = section.querySelector('.add-param-parameter');
        const typeSel = section.querySelector('.add-param-type');
        const parameter = paramSel && paramSel.value;
        const type = typeSel && typeSel.value;
        if (!parameter || !type) continue;
        let value = getParamValueFromSection(section, type);
        if (type === 'tolerance' && (value === null || value === '')) {
          if (elements.addParameterError) elements.addParameterError.textContent = 'Parameter ' + (i + 1) + ': Enter a number for Tolerance.';
          return;
        }
        toSave.push({ parameter, type, value });
      }
      if (toSave.length === 0) {
        if (elements.addParameterError) elements.addParameterError.textContent = 'Fill at least one parameter (Parameter, Type).';
        return;
      }
      showLoading();
      try {
        for (let i = 0; i < toSave.length; i++) {
          const one = toSave[i];
          await apiRequest('raw-qc/parameter', {
            method: 'POST',
            body: JSON.stringify({
              database: state.selectedDatabase,
              itemGroupId: itemGroupId,
              parameter: one.parameter,
              type: one.type,
              value: one.value,
            }),
          });
        }
        hideLoading();
        alert('Saved ' + toSave.length + ' parameter(s) successfully.');
        closeAddParameterModal();
      } catch (err) {
        hideLoading();
        if (elements.addParameterError) elements.addParameterError.textContent = err.message || 'Failed to save parameters';
      }
    });
  }

  if (elements.btnAddParameter) {
    elements.btnAddParameter.addEventListener('click', function() {
      if (!state.currentUsername) { alert('Please log in first.'); return; }
      openAddParameterModal();
    });
  }
  if (elements.btnAddParameterModalClose) elements.btnAddParameterModalClose.addEventListener('click', closeAddParameterModal);
  if (elements.btnAddParameterCancel) elements.btnAddParameterCancel.addEventListener('click', closeAddParameterModal);
  if (elements.addParameterModal) {
    elements.addParameterModal.addEventListener('click', function(e) {
      if (e.target === elements.addParameterModal) closeAddParameterModal();
    });
  }

  function openModifyItemGroupModal() {
    if (!elements.modifyItemGroupModal) return;
    if (elements.modifyItemGroupError) elements.modifyItemGroupError.textContent = '';
    if (elements.modifyItemGroupSelect) elements.modifyItemGroupSelect.innerHTML = '<option value="">Select item type</option>';
    if (elements.modifyItemGroupList) elements.modifyItemGroupList.classList.add('hidden');
    if (elements.modifyItemGroupEmpty) elements.modifyItemGroupEmpty.classList.add('hidden');
    if (elements.modifyItemGroupLoading) elements.modifyItemGroupLoading.classList.add('hidden');
    showLoading();
    fetchItemTypes().then(function(rows) {
      rows.forEach(function(r) {
        const opt = document.createElement('option');
        opt.value = r.itemGroupId;
        opt.textContent = (r.itemType || '') + ' (Group ' + r.itemGroupId + ')';
        if (elements.modifyItemGroupSelect) elements.modifyItemGroupSelect.appendChild(opt);
      });
      const currentItemType = elements.addParamItemType && elements.addParamItemType.value;
      if (currentItemType && elements.modifyItemGroupSelect) {
        elements.modifyItemGroupSelect.value = currentItemType;
        loadModifyParamsForGroup(currentItemType);
      }
      elements.modifyItemGroupModal.classList.remove('hidden');
    }).catch(function(err) {
      alert('Failed to load item types: ' + err.message);
    }).finally(hideLoading);
  }

  function closeModifyItemGroupModal() {
    if (elements.modifyItemGroupModal) elements.modifyItemGroupModal.classList.add('hidden');
  }

  function renderModifyParamList(params) {
    if (!elements.modifyItemGroupTbody) return;
    elements.modifyItemGroupTbody.innerHTML = '';
    const active = (params || []).filter(function(p) { return !p.isDeleted; });
    if (active.length === 0) {
      if (elements.modifyItemGroupList) elements.modifyItemGroupList.classList.add('hidden');
      if (elements.modifyItemGroupEmpty) {
        elements.modifyItemGroupEmpty.classList.remove('hidden');
        elements.modifyItemGroupEmpty.textContent = 'No parameters for this group. Add them from the Add Parameter form.';
      }
      return;
    }
    if (elements.modifyItemGroupEmpty) elements.modifyItemGroupEmpty.classList.add('hidden');
    if (elements.modifyItemGroupList) elements.modifyItemGroupList.classList.remove('hidden');
    active.forEach(function(p) {
      const tr = document.createElement('tr');
      tr.setAttribute('data-param-id', String(p.id));
      tr.innerHTML = '<td class="param-name">' + escapeHtml(p.parameter) + '</td>' +
        '<td class="param-type">' + escapeHtml(p.type) + '</td>' +
        '<td class="param-value">' + escapeHtml(p.value != null ? p.value : '') + '</td>' +
        '<td><button type="button" class="btn-secondary small modify-param-edit">Edit</button> ' +
        '<button type="button" class="btn-secondary small modify-param-delete">Delete</button></td>';
      elements.modifyItemGroupTbody.appendChild(tr);
    });
  }

  function escapeHtml(s) {
    const div = document.createElement('div');
    div.textContent = s == null ? '' : String(s);
    return div.innerHTML;
  }

  async function loadModifyParamsForGroup(itemGroupId) {
    if (!itemGroupId) {
      renderModifyParamList([]);
      return;
    }
    if (elements.modifyItemGroupLoading) elements.modifyItemGroupLoading.classList.remove('hidden');
    if (elements.modifyItemGroupList) elements.modifyItemGroupList.classList.add('hidden');
    if (elements.modifyItemGroupEmpty) elements.modifyItemGroupEmpty.classList.add('hidden');
    try {
      const data = await apiRequest('raw-qc/parameters-by-group', {
        method: 'POST',
        body: JSON.stringify({ database: state.selectedDatabase, itemGroupId: itemGroupId }),
      });
      if (elements.modifyItemGroupLoading) elements.modifyItemGroupLoading.classList.add('hidden');
      renderModifyParamList(data.data || []);
    } catch (err) {
      if (elements.modifyItemGroupLoading) elements.modifyItemGroupLoading.classList.add('hidden');
      if (elements.modifyItemGroupError) elements.modifyItemGroupError.textContent = err.message || 'Failed to load parameters';
    }
  }

  if (elements.btnModifyItemGroup) {
    elements.btnModifyItemGroup.addEventListener('click', function() {
      if (!state.currentUsername) { alert('Please log in first.'); return; }
      openModifyItemGroupModal();
    });
  }
  if (elements.modifyItemGroupSelect) {
    elements.modifyItemGroupSelect.addEventListener('change', function() {
      const id = elements.modifyItemGroupSelect.value;
      if (elements.modifyItemGroupError) elements.modifyItemGroupError.textContent = '';
      loadModifyParamsForGroup(id || null);
    });
  }
  if (elements.btnModifyItemGroupClose) elements.btnModifyItemGroupClose.addEventListener('click', closeModifyItemGroupModal);
  if (elements.btnModifyItemGroupDone) elements.btnModifyItemGroupDone.addEventListener('click', closeModifyItemGroupModal);
  if (elements.modifyItemGroupModal) {
    elements.modifyItemGroupModal.addEventListener('click', function(e) {
      if (e.target === elements.modifyItemGroupModal) closeModifyItemGroupModal();
    });
  }

  if (elements.modifyItemGroupTbody) {
    elements.modifyItemGroupTbody.addEventListener('click', async function(ev) {
      const row = ev.target.closest('tr');
      if (!row) return;
      const paramId = row.getAttribute('data-param-id');
      const editBtn = ev.target.closest('.modify-param-edit');
      const deleteBtn = ev.target.closest('.modify-param-delete');
      const saveBtn = ev.target.closest('.modify-param-save');
      const cancelBtn = ev.target.closest('.modify-param-cancel');

      if (deleteBtn) {
        if (!paramId) return;
        if (!confirm('Soft-delete this parameter? It will no longer appear in new inspections.')) return;
        showLoading();
        try {
          await apiRequest('raw-qc/parameter/' + paramId + '/delete', {
            method: 'POST',
            body: JSON.stringify({ database: state.selectedDatabase }),
          });
          hideLoading();
          const itemGroupId = elements.modifyItemGroupSelect && elements.modifyItemGroupSelect.value;
          loadModifyParamsForGroup(itemGroupId || null);
        } catch (err) {
          hideLoading();
          alert(err.message || 'Failed to delete parameter');
        }
        return;
      }
      if (cancelBtn) {
        const itemGroupId = elements.modifyItemGroupSelect && elements.modifyItemGroupSelect.value;
        loadModifyParamsForGroup(itemGroupId || null);
        return;
      }
      if (saveBtn) {
        if (!paramId) return;
        const nameInput = row.querySelector('.modify-param-name-edit');
        const typeSelect = row.querySelector('.modify-param-type-edit');
        const valueInput = row.querySelector('.modify-param-value-edit');
        const parameter = nameInput && nameInput.value ? nameInput.value.trim() : '';
        const type = typeSelect && typeSelect.value ? typeSelect.value : '';
        const value = valueInput && valueInput.value ? valueInput.value.trim() : null;
        if (!parameter) { alert('Parameter name is required.'); return; }
        showLoading();
        try {
          await apiRequest('raw-qc/parameter/' + paramId, {
            method: 'PATCH',
            body: JSON.stringify({
              database: state.selectedDatabase,
              parameter: parameter,
              type: type,
              value: value,
            }),
          });
          hideLoading();
          const itemGroupId = elements.modifyItemGroupSelect && elements.modifyItemGroupSelect.value;
          loadModifyParamsForGroup(itemGroupId || null);
        } catch (err) {
          hideLoading();
          alert(err.message || 'Failed to update parameter');
        }
        return;
      }
      if (editBtn) {
        if (row.classList.contains('editing')) return;
        const nameCell = row.querySelector('.param-name');
        const typeCell = row.querySelector('.param-type');
        const valueCell = row.querySelector('.param-value');
        const currentName = nameCell && nameCell.textContent;
        const currentType = typeCell && typeCell.textContent;
        const currentValue = valueCell ? valueCell.textContent : '';
        const typeSelect = '<select class="modify-param-type-edit"><option value="tolerance"' + (currentType === 'tolerance' ? ' selected' : '') + '>Tolerance</option><option value="value"' + (currentType === 'value' ? ' selected' : '') + '>Value</option><option value="dropdown"' + (currentType === 'dropdown' ? ' selected' : '') + '>Dropdown</option></select>';
        nameCell.innerHTML = '<input type="text" class="modify-param-name-edit" value="' + escapeHtml(currentName) + '" />';
        typeCell.innerHTML = typeSelect;
        valueCell.innerHTML = '<input type="text" class="modify-param-value-edit" value="' + escapeHtml(currentValue) + '" />';
        row.classList.add('editing');
        const actionsCell = row.querySelector('td:last-child');
        if (actionsCell) {
          actionsCell.innerHTML = '<button type="button" class="btn-primary small modify-param-save">Save</button> <button type="button" class="btn-secondary small modify-param-cancel">Cancel</button>';
        }
      }
    });
  }

  if (elements.dashboardModalClose) elements.dashboardModalClose.addEventListener('click', closeDashboardModal);
  if (elements.dashboardModalCancel) elements.dashboardModalCancel.addEventListener('click', closeDashboardModal);
  if (elements.dashboardModalForm) {
    elements.dashboardModalForm.addEventListener('submit', function(ev) {
      ev.preventDefault();
      const start = elements.dashboardStartDateInput && elements.dashboardStartDateInput.value;
      const end = elements.dashboardEndDateInput && elements.dashboardEndDateInput.value;
      if (!start || !end) {
        alert('Select start and end dates.');
        return;
      }
      if (new Date(start) > new Date(end)) {
        alert('Start date cannot be after end date.');
        return;
      }
      loadDashboardData(start, end);
    });
  }
  if (elements.dashboardFetchBtn) {
    elements.dashboardFetchBtn.addEventListener('click', function(ev) {
      ev.preventDefault();
      applyDashboardFilter();
    });
  }
  if (elements.dashboardTableBody) {
    elements.dashboardTableBody.addEventListener('click', async function(ev) {
      const btn = ev.target.closest('.entry-count-link');
      if (!btn) return;
      const rowIdx = parseInt(btn.getAttribute('data-row-index'), 10);
      const rows = state.dashboard.filteredData || state.dashboard.data || [];
      const row = rows[rowIdx];
      if (!row) return;
      const userId = getRowUserId(row);
      if (userId == null) {
        alert('User ID not available for this row.');
        return;
      }
      const start = state.dashboard.startDate;
      const end = state.dashboard.endDate;
      if (!start || !end) {
        alert('Date range missing.');
        return;
      }
      const userName = getRowUserName(row) || 'Inspector';
      showLoading();
      try {
        const detailRows = await fetchAuditDetail(start, end, userId);
        renderAuditDetailModal(detailRows, 'Audit detail: ' + userName + ' (' + start + ' – ' + end + ')');
        openAuditDetailModal();
      } catch (e) {
        alert('Failed to load detail: ' + e.message);
      } finally {
        hideLoading();
      }
    });
  }
  if (elements.btnDashboardAuditDetailClose) elements.btnDashboardAuditDetailClose.addEventListener('click', closeAuditDetailModal);
  if (elements.btnDashboardAuditDetailDone) elements.btnDashboardAuditDetailDone.addEventListener('click', closeAuditDetailModal);
  if (elements.btnBackToProcessesFromDashboard) {
    elements.btnBackToProcessesFromDashboard.addEventListener('click', showPendingGRNsSection);
  }

  if (elements.loginForm) {
    elements.loginForm.addEventListener('submit', async function(ev) {
      ev.preventDefault();
      const username = (elements.usernameInput && elements.usernameInput.value) ? elements.usernameInput.value.trim() : '';
      const database = elements.databaseSelect && elements.databaseSelect.value;
      if (!username || !database) {
        showError('Enter username and select database', elements.loginError);
        return;
      }
      await login(username, database);
    });
  }
  if (elements.logoutBtn) elements.logoutBtn.addEventListener('click', logout);

  hideLoading();
  if (!restoreSession()) {
    showSection(elements.loginSection, 'login');
  }
})();
