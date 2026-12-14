// Oceaneering MyCNAV Portal — Core Reactive Controller v2
(function () {
  'use strict';

  // State Model
  const state = {
    activeTenant: 'CUST-10492',
    currentRole: 'KAM', // 'KAM' (Elena) or 'CUSTOMER' (Capt. Vance)
    currentPricingTier: 'Tier 2 - Commercial Offshore Commercial 2025',
    peopleSoftStatus: 'Active - Good Standing', // 'Active - Good Standing', 'Tolerated (Cached 8d ago)', 'On Hold'
    blacklistRegistry: ['300888888888888', '300999000111222'],
    wizardStep: 1,
    tableDensity: 'balanced',
    
    // Initial Fleet Receivers
    receivers: [
      {
        id: 'REC-101',
        imei: '300234063904810',
        vessel: 'Ocean Challenger (IMO 9384728)',
        imo: '9384728',
        provider: 'Hemisphere/Atlas',
        startUtc: '2025-05-01 00:00',
        endUtc: '2025-06-30 23:59',
        status: 'Active',
        isFoc: false,
        daysRemaining: 18
      },
      {
        id: 'REC-102',
        imei: '300234063904811',
        vessel: 'Pacific Explorer (IMO 9384729)',
        imo: '9384729',
        provider: 'Iridium',
        startUtc: '2025-06-01 00:00',
        endUtc: '2025-06-18 23:59',
        status: 'Active',
        isFoc: false,
        daysRemaining: 6 // Expiring in 7 days
      },
      {
        id: 'REC-103',
        imei: '300234063904812',
        vessel: 'Deepwater Pioneer (IMO 9384730)',
        imo: '9384730',
        provider: 'DDK',
        startUtc: '2025-06-05 00:00',
        endUtc: '2025-06-16 12:00',
        status: 'Active',
        isFoc: false,
        daysRemaining: 4 // Expiring in 7 days
      },
      {
        id: 'REC-104',
        imei: '300234063904813',
        vessel: 'Arctic Supporter (IMO 9384731)',
        imo: '9384731',
        provider: 'Hemisphere/Atlas',
        startUtc: '2025-06-02 00:00',
        endUtc: '2025-06-15 00:00',
        status: 'Active',
        isFoc: false,
        daysRemaining: 3 // Expiring in 7 days
      },
      {
        id: 'REC-105',
        imei: '300234063904814',
        vessel: 'North Sea Guardian (IMO 9384732)',
        imo: '9384732',
        provider: 'Iridium',
        startUtc: '2025-06-01 00:00',
        endUtc: '2025-06-19 23:59',
        status: 'Active',
        isFoc: false,
        daysRemaining: 7 // Expiring in 7 days
      },
      {
        id: 'REC-106',
        imei: '300234063904855',
        vessel: 'Atlantic Supporter (IMO 9384733)',
        imo: '9384733',
        provider: 'Hemisphere/Atlas',
        startUtc: new Date().toISOString().replace('T', ' ').substring(0, 16),
        endUtc: new Date(Date.now() + 24 * 3600 * 1000).toISOString().replace('T', ' ').substring(0, 16),
        status: 'Active',
        isFoc: true,
        daysRemaining: 1
      },
      {
        id: 'REC-107',
        imei: '300234063904856',
        vessel: 'Baltic Osprey (IMO 9384734)',
        imo: '9384734',
        provider: 'DDK',
        startUtc: new Date().toISOString().replace('T', ' ').substring(0, 16),
        endUtc: new Date(Date.now() + 24 * 3600 * 1000).toISOString().replace('T', ' ').substring(0, 16),
        status: 'Active',
        isFoc: true,
        daysRemaining: 1
      },
      {
        id: 'REC-108',
        imei: '300234063904815',
        vessel: 'Gulf Surveyor (IMO 9384735)',
        imo: '9384735',
        provider: 'Iridium',
        startUtc: '2025-07-01 00:00',
        endUtc: '2025-12-31 23:59',
        status: 'Scheduled',
        isFoc: false,
        daysRemaining: 190
      }
    ],

    // Customer Users Roster
    users: [
      {
        name: 'Captain David Vance',
        email: 'd.vance@oceanfleet.com',
        role: 'Customer Admin',
        status: 'Active SSO (Entra ID)'
      },
      {
        name: 'Sarah Jenkins',
        email: 's.jenkins@oceanfleet.com',
        role: 'Customer Finance',
        status: 'Active SSO (Entra ID)'
      },
      {
        name: 'Markus Lind',
        email: 'm.lind@oceanfleet.com',
        role: 'Customer User',
        status: 'Active SSO (Entra ID)'
      }
    ],

    // Staged Idempotent Billing Queue
    billingQueue: [
      {
        guid: '3a5b6c7d-8888-4444-9999-123456789abc',
        imei: '300234063904810',
        amount: 485.00,
        status: 'Pending Retry',
        createdUtc: '2025-06-12 04:15 UTC'
      }
    ],

    // Immutable Audit Logs
    auditLogs: [
      {
        id: 'TX-9901',
        timestamp: '2025-06-12 08:30:12 UTC',
        action: 'Activation',
        actor: 'd.vance@oceanfleet.com',
        ip: '198.51.100.44',
        target: '300234063904810',
        stateDiff: {
          previous: 'Decommissioned',
          current: 'Active',
          provider: 'Hemisphere/Atlas',
          billing_key: '3a5b6c7d-8888-4444-9999-123456789abc'
        }
      },
      {
        id: 'TX-9900',
        timestamp: '2025-06-12 04:12:00 UTC',
        action: 'Blacklist Block',
        actor: 'system.daemon@oceaneering.com',
        ip: '127.0.0.1',
        target: '300888888888888',
        stateDiff: {
          blocked_reason: 'Flagged stolen hardware',
          billing_impact: 'Zero dollars ($0.00)'
        }
      }
    ]
  };

  // Utility Toast Notification
  function showToast(message, type = 'info') {
    const container = document.getElementById('toast-container');
    const toast = document.createElement('div');
    toast.className = `p-4 rounded-xl shadow-xl text-xs font-semibold flex items-center justify-between gap-3 text-white transition-all transform duration-300 pointer-events-auto ${
      type === 'success' ? 'bg-emerald-600' :
      type === 'error' ? 'bg-red-600' :
      type === 'warning' ? 'bg-amber-600' : 'bg-slate-900'
    }`;
    toast.innerHTML = `
      <div class="flex items-center gap-2">
        <span>${type === 'success' ? '&check;' : type === 'error' ? '&times;' : '!'}</span>
        <span>${message}</span>
      </div>
      <button type="button" class="text-white/80 hover:text-white">&times;</button>
    `;
    toast.querySelector('button').addEventListener('click', () => toast.remove());
    container.appendChild(toast);
    setTimeout(() => {
      toast.classList.add('opacity-0', 'translate-x-4');
      setTimeout(() => toast.remove(), 300);
    }, 4500);
  }

  // Generate Idempotent GUID
  function generateGuid() {
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function (c) {
      const r = Math.random() * 16 | 0;
      const v = c === 'x' ? r : (r & 0x3 | 0x8);
      return v.toString(16);
    });
  }

  // Navigation Tab Switching
  function setupNavigation() {
    const tabs = document.querySelectorAll('.nav-tab');

    tabs.forEach(tab => {
      tab.addEventListener('click', () => {
        const targetId = tab.getAttribute('data-tab');
        switchScreen(targetId);
      });
    });

    document.getElementById('btn-quick-new-activation').addEventListener('click', () => {
      switchScreen('screen-activation-wizard');
    });

    document.getElementById('btn-wizard-back-fleet').addEventListener('click', () => {
      switchScreen('screen-activation-dashboard');
    });
  }

  function switchScreen(screenId) {
    const tabs = document.querySelectorAll('.nav-tab');
    const views = document.querySelectorAll('.screen-view');

    views.forEach(v => {
      if (v.id === screenId) {
        v.classList.remove('hidden');
        v.classList.add('block');
      } else {
        v.classList.add('hidden');
        v.classList.remove('block');
      }
    });

    tabs.forEach(t => {
      if (t.getAttribute('data-tab') === screenId) {
        t.classList.add('active', 'bg-slate-800', 'text-white', 'border-b-2', 'border-cyan-400');
        t.classList.remove('text-slate-300');
      } else {
        t.classList.remove('active', 'bg-slate-800', 'text-white', 'border-b-2', 'border-cyan-400');
        t.classList.add('text-slate-300');
      }
    });

    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  // Setup Table Density Toggle (Incorporating UX Best Practice #1)
  function setupDensityControls() {
    const table = document.getElementById('receivers-table');
    const btnCompact = document.getElementById('density-compact');
    const btnBalanced = document.getElementById('density-balanced');
    const btnComfortable = document.getElementById('density-comfortable');
    const buttons = [btnCompact, btnBalanced, btnComfortable];

    function setActiveDensity(density, activeBtn) {
      state.tableDensity = density;
      table.classList.remove('density-compact', 'density-balanced', 'density-comfortable');
      table.classList.add(`density-${density}`);

      buttons.forEach(b => {
        b.className = 'px-2.5 py-1 rounded transition text-slate-600 hover:text-slate-900';
      });
      activeBtn.className = 'px-2.5 py-1 rounded bg-white shadow-sm font-bold text-cyan-800 transition';
      showToast(`Fleet table density updated to: ${density.toUpperCase()}`, 'info');
    }

    btnCompact.addEventListener('click', () => setActiveDensity('compact', btnCompact));
    btnBalanced.addEventListener('click', () => setActiveDensity('balanced', btnBalanced));
    btnComfortable.addEventListener('click', () => setActiveDensity('comfortable', btnComfortable));
  }

  // Render Fleet Overview Screen
  function renderFleetTable(filter = 'all', searchQuery = '') {
    const tbody = document.getElementById('receivers-table-body');
    const emptyState = document.getElementById('fleet-empty-state');
    tbody.innerHTML = '';

    let filtered = state.receivers.filter(r => {
      if (filter === 'active' && r.status !== 'Active') return false;
      if (filter === 'scheduled' && r.status !== 'Scheduled') return false;
      if (filter === 'foc' && !r.isFoc) return false;
      if (filter === 'expiring' && (r.daysRemaining > 7 || r.status !== 'Active')) return false;

      if (searchQuery) {
        const q = searchQuery.toLowerCase();
        return r.imei.toLowerCase().includes(q) ||
               r.vessel.toLowerCase().includes(q) ||
               r.imo.includes(q) ||
               r.provider.toLowerCase().includes(q);
      }
      return true;
    });

    if (filtered.length === 0) {
      emptyState.classList.remove('hidden');
    } else {
      emptyState.classList.add('hidden');
    }

    filtered.forEach(item => {
      const tr = document.createElement('tr');
      tr.className = 'hover:bg-slate-50/80 transition';

      const statusBadge = item.status === 'Active' 
        ? `<span class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800"><span class="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>Active</span>`
        : `<span class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-blue-100 text-blue-800"><span class="w-1.5 h-1.5 rounded-full bg-blue-500"></span>Scheduled</span>`;

      const focBadge = item.isFoc
        ? `<span class="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-bold bg-purple-100 text-purple-900 border border-purple-300 ml-1.5"><svg class="w-3 h-3 text-purple-700" fill="currentColor" viewBox="0 0 20 20"><path fill-rule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm1-12a1 1 0 10-2 0v4a1 1 0 00.293.707l2.828 2.829a1 1 0 101.415-1.415L11 9.586V6z" clip-rule="evenodd"></path></svg>FOC Trial (24h)</span>`
        : '';

      const expiringBadge = (item.daysRemaining <= 7 && item.status === 'Active' && !item.isFoc)
        ? `<span class="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-bold bg-rose-100 text-rose-800 border border-rose-300 ml-1.5">Expires in ${item.daysRemaining}d</span>`
        : '';

      tr.innerHTML = `
        <td class="px-4 py-3">
          <div class="font-bold text-slate-900">${item.vessel}</div>
          <div class="text-xs text-slate-500">IMO: ${item.imo}</div>
        </td>
        <td class="px-4 py-3 font-mono text-xs font-semibold text-slate-800">
          ${item.imei}
        </td>
        <td class="px-4 py-3 text-xs text-slate-600 font-medium">
          ${item.provider}
        </td>
        <td class="px-4 py-3 text-xs text-slate-600">
          <div><span class="text-slate-400">Start:</span> ${item.startUtc}</div>
          <div><span class="text-slate-400">End:</span> ${item.endUtc}</div>
        </td>
        <td class="px-4 py-3">
          <div class="flex flex-wrap items-center gap-1">
            ${statusBadge}
            ${focBadge}
            ${expiringBadge}
          </div>
        </td>
        <td class="px-4 py-3 text-right">
          <div class="flex items-center justify-end gap-1.5">
            <button type="button" class="btn-extend px-2.5 py-1 text-xs font-semibold rounded bg-cyan-50 text-cyan-700 hover:bg-cyan-100 border border-cyan-200 min-h-[36px]" data-imei="${item.imei}">
              Extend
            </button>
            <button type="button" class="btn-deactivate px-2 py-1 text-xs font-medium rounded text-slate-600 hover:text-red-600 min-h-[36px]" data-imei="${item.imei}">
              Deactivate
            </button>
          </div>
        </td>
      `;
      tbody.appendChild(tr);
    });

    // Bind dynamic row actions
    tbody.querySelectorAll('.btn-extend').forEach(btn => {
      btn.addEventListener('click', (e) => {
        const imei = e.currentTarget.getAttribute('data-imei');
        prepareContiguousExtension(imei);
      });
    });

    tbody.querySelectorAll('.btn-deactivate').forEach(btn => {
      btn.addEventListener('click', (e) => {
        const imei = e.currentTarget.getAttribute('data-imei');
        deactivateReceiver(imei);
      });
    });

    updateKpis();
  }

  function updateKpis() {
    const active = state.receivers.filter(r => r.status === 'Active').length;
    const expiring = state.receivers.filter(r => r.status === 'Active' && r.daysRemaining <= 7 && !r.isFoc).length;
    const foc = state.receivers.filter(r => r.status === 'Active' && r.isFoc).length;

    document.getElementById('kpi-active-count').textContent = active;
    document.getElementById('kpi-expiring-count').textContent = expiring;
    document.getElementById('kpi-foc-count').textContent = foc;
  }

  function setupFleetFilters() {
    const pills = document.querySelectorAll('.filter-pill');
    const searchInput = document.getElementById('input-fleet-search');
    let activeFilter = 'all';

    pills.forEach(pill => {
      pill.addEventListener('click', () => {
        pills.forEach(p => p.classList.remove('active'));
        pill.classList.add('active');
        activeFilter = pill.getAttribute('data-filter');
        renderFleetTable(activeFilter, searchInput.value);
      });
    });

    searchInput.addEventListener('input', () => {
      renderFleetTable(activeFilter, searchInput.value);
    });

    // Expiring KPI Click filter
    document.getElementById('kpi-expiring-card').addEventListener('click', () => {
      pills.forEach(p => {
        if (p.getAttribute('data-filter') === 'expiring') {
          p.classList.add('active');
        } else {
          p.classList.remove('active');
        }
      });
      activeFilter = 'expiring';
      renderFleetTable('expiring', searchInput.value);
      showToast('Filtered table to 4 expiring vessel licenses.', 'warning');
    });

    document.getElementById('btn-reset-filters').addEventListener('click', () => {
      searchInput.value = '';
      pills.forEach(p => p.classList.remove('active'));
      pills[0].classList.add('active');
      renderFleetTable('all', '');
    });

    document.getElementById('btn-export-entitlements').addEventListener('click', () => {
      showToast('Generating encrypted CSV entitlements report for CUST-10492...', 'info');
      setTimeout(() => showToast('Export completed: Entitlements-CUST-10492.csv downloaded', 'success'), 1200);
    });
  }

  // Deactivate Action
  function deactivateReceiver(imei) {
    const rec = state.receivers.find(r => r.imei === imei);
    if (!rec) return;
    rec.status = 'Decommissioned';
    
    addAuditLog('Deactivation', rec.imei, {
      action: 'Receiver deactivation requested',
      previous_state: 'Active',
      new_state: 'Decommissioned'
    });

    showToast(`Receiver IMEI ${imei} deactivated successfully across vendor APIs.`, 'info');
    renderFleetTable();
  }

  // Wizard Setup: Stepper Navigation & Anti-Collision Visualizer
  function setupActivationWizard() {
    const imeiInput = document.getElementById('input-imei');
    const submitBtn = document.getElementById('btn-submit-activation');
    const focToggle = document.getElementById('input-foc-toggle');
    const focLockedExpiry = document.getElementById('foc-locked-expiry');
    const focExpiryTime = document.getElementById('foc-expiry-time');
    const scheduleDateInputs = document.getElementById('schedule-date-inputs');
    const activationTypeRadios = document.querySelectorAll('input[name="activation-type"]');
    const providerRadios = document.querySelectorAll('input[name="provider"]');
    const summaryGuid = document.getElementById('summary-guid');
    const summaryPriceTag = document.getElementById('summary-price-tag');
    const quickBlacklistBtn = document.getElementById('btn-quick-blacklist');
    const startDateInput = document.getElementById('input-start-date');
    const endDateInput = document.getElementById('input-end-date');

    summaryGuid.textContent = generateGuid();

    // Quick paste blacklisted IMEI
    quickBlacklistBtn.addEventListener('click', () => {
      imeiInput.value = '300888888888888';
      validateFormState();
    });

    // Radio mode toggle (Immediate vs Scheduled)
    activationTypeRadios.forEach(radio => {
      radio.addEventListener('change', () => {
        if (radio.value === 'scheduled') {
          scheduleDateInputs.classList.remove('hidden');
        } else {
          scheduleDateInputs.classList.add('hidden');
        }
        validateFormState();
      });
    });

    // Provider change
    providerRadios.forEach(pr => {
      pr.addEventListener('change', () => {
        document.getElementById('summary-provider').textContent = pr.value;
        document.querySelectorAll('.provider-card').forEach(c => c.classList.remove('selected', 'border-cyan-500', 'bg-cyan-50/30'));
        pr.closest('label').classList.add('selected', 'border-cyan-500', 'bg-cyan-50/30');
      });
    });

    // Date input changes for real-time anti-collision checking
    startDateInput.addEventListener('input', validateFormState);
    endDateInput.addEventListener('input', validateFormState);
    imeiInput.addEventListener('input', validateFormState);

    // Stepper Page Navigation Buttons
    document.getElementById('btn-step1-next').addEventListener('click', () => {
      if (!validateFormState()) return;
      setWizardStep(2);
    });

    document.getElementById('btn-step2-prev').addEventListener('click', () => setWizardStep(1));
    document.getElementById('btn-step2-next').addEventListener('click', () => {
      if (!validateFormState()) return;
      populateReviewStep();
      setWizardStep(3);
    });

    document.getElementById('btn-step3-prev').addEventListener('click', () => setWizardStep(2));

    // FOC Trial 24h toggle
    focToggle.addEventListener('change', () => {
      if (focToggle.checked) {
        const expiry = new Date(Date.now() + 24 * 3600 * 1000).toISOString().replace('T', ' ').substring(0, 16);
        focExpiryTime.textContent = `${expiry} UTC`;
        focLockedExpiry.classList.remove('hidden');
        summaryPriceTag.innerHTML = '$0.00 <span class="text-xs text-purple-700 font-bold uppercase">(FOC Promotional)</span>';
      } else {
        focLockedExpiry.classList.add('hidden');
        summaryPriceTag.innerHTML = '$485.00 <span class="text-xs font-normal text-slate-500">USD</span>';
      }
      validateFormState();
    });

    // Submit Handler
    submitBtn.addEventListener('click', () => {
      handleActivationSubmission();
    });

    // Wizard Dual Mode Toggle
    document.getElementById('btn-mode-single').addEventListener('click', () => {
      document.getElementById('wizard-single-mode').classList.remove('hidden');
      document.getElementById('wizard-bulk-mode').classList.add('hidden');
      document.getElementById('btn-mode-single').classList.add('border-cyan-500', 'text-cyan-600', 'border-b-2');
      document.getElementById('btn-mode-bulk').classList.remove('border-cyan-500', 'text-cyan-600', 'border-b-2');
    });

    document.getElementById('btn-mode-bulk').addEventListener('click', () => {
      document.getElementById('wizard-single-mode').classList.add('hidden');
      document.getElementById('wizard-bulk-mode').classList.remove('hidden');
      document.getElementById('btn-mode-bulk').classList.add('border-cyan-500', 'text-cyan-600', 'border-b-2');
      document.getElementById('btn-mode-single').classList.remove('border-cyan-500', 'text-cyan-600', 'border-b-2');
    });

    // Bulk Dropzone Simulation
    const dropzone = document.getElementById('bulk-dropzone');
    const fileInput = document.getElementById('bulk-file-input');
    dropzone.addEventListener('click', () => fileInput.click());
    fileInput.addEventListener('change', () => {
      document.getElementById('bulk-results-area').classList.remove('hidden');
      showToast('Loaded batch CSV manifest: 3 lines parsed with partial error isolation (Scenario verified).', 'info');
    });

    document.getElementById('btn-commit-bulk').addEventListener('click', () => {
      state.receivers.unshift({
        id: 'REC-BULK-1',
        imei: '300234063904811',
        vessel: 'Pacific Explorer (IMO 9384729)',
        imo: '9384729',
        provider: 'Iridium',
        startUtc: '2025-06-01 00:00',
        endUtc: '2025-12-31 23:59',
        status: 'Active',
        isFoc: false,
        daysRemaining: 180
      });
      state.receivers.unshift({
        id: 'REC-BULK-3',
        imei: '300234063904812',
        vessel: 'Arctic Supporter (IMO 9384731)',
        imo: '9384731',
        provider: 'Iridium',
        startUtc: '2025-06-01 00:00',
        endUtc: '2025-12-31 23:59',
        status: 'Active',
        isFoc: false,
        daysRemaining: 180
      });
      renderFleetTable();
      showToast('Committed 2 valid lines to fleet active status. Line 2 kept in failure queue (VNDR-ERR-4001).', 'success');
      switchScreen('screen-activation-dashboard');
    });
  }

  // Step Navigation Engine
  function setWizardStep(stepNumber) {
    state.wizardStep = stepNumber;
    [1, 2, 3].forEach(step => {
      const page = document.getElementById(`step-content-${step}`);
      const item = document.querySelector(`.step-item[data-step="${step}"]`);
      const circle = item.querySelector('.step-circle');

      if (step === stepNumber) {
        page.classList.remove('hidden');
        item.classList.remove('opacity-50');
        circle.className = 'step-circle w-8 h-8 rounded-full bg-cyan-600 text-white font-bold flex items-center justify-center text-sm shadow';
      } else if (step < stepNumber) {
        page.classList.add('hidden');
        item.classList.remove('opacity-50');
        circle.className = 'step-circle w-8 h-8 rounded-full bg-emerald-600 text-white font-bold flex items-center justify-center text-sm';
        circle.innerHTML = '&check;';
      } else {
        page.classList.add('hidden');
        item.classList.add('opacity-50');
        circle.className = 'step-circle w-8 h-8 rounded-full bg-slate-200 text-slate-700 font-bold flex items-center justify-center text-sm';
        circle.textContent = step;
      }
    });
  }

  function populateReviewStep() {
    const imei = document.getElementById('input-imei').value.trim();
    const vesselText = document.getElementById('select-vessel').options[document.getElementById('select-vessel').selectedIndex].text;
    const provider = document.querySelector('input[name="provider"]:checked').value;
    const isScheduled = document.querySelector('input[name="activation-type"][value="scheduled"]').checked;
    const isFoc = document.getElementById('input-foc-toggle').checked;

    document.getElementById('review-imei').textContent = imei;
    document.getElementById('review-vessel').textContent = vesselText;
    document.getElementById('review-provider').textContent = provider;
    document.getElementById('review-timing').textContent = isFoc 
      ? '24h Promotional FOC Trial (Immediate)' 
      : (isScheduled ? 'Scheduled Contiguous Window' : 'Immediate (ASAP)');
  }

  // Validate Form State according to Gherkin Business Rules
  function validateFormState() {
    const imei = document.getElementById('input-imei').value.trim();
    const validationBanner = document.getElementById('wizard-validation-banner');
    const bannerTitle = document.getElementById('banner-title');
    const bannerDesc = document.getElementById('banner-desc');
    const bannerIcon = document.getElementById('banner-icon');
    const submitBtn = document.getElementById('btn-submit-activation');
    const submitText = document.getElementById('submit-btn-text');
    const chkBlacklist = document.getElementById('chk-blacklist');
    const chkCollision = document.getElementById('chk-collision');
    const chkPeoplesoft = document.getElementById('chk-peoplesoft');
    const timelineIcon = document.getElementById('timeline-icon');
    const timelineLabel = document.getElementById('timeline-label');
    const timelineDescription = document.getElementById('timeline-description');
    const timelineDates = document.getElementById('timeline-dates');
    
    // 1. Blacklist Check
    if (state.blacklistRegistry.includes(imei)) {
      validationBanner.className = 'rounded-lg p-4 border flex items-start gap-3 bg-red-50 border-red-300 text-red-900';
      bannerIcon.className = 'w-5 h-5 flex-shrink-0 text-red-600 mt-0.5';
      bannerIcon.innerHTML = '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"/>';
      bannerTitle.textContent = 'Receiver hardware is flagged on Blacklist';
      bannerDesc.textContent = 'Hardware serial matched the maritime stolen/blacklisted registry. Activation is strictly blocked. Zero billing or vendor transactions generated.';
      validationBanner.classList.remove('hidden');
      submitBtn.disabled = true;
      submitBtn.classList.add('opacity-50', 'cursor-not-allowed');
      submitText.textContent = 'Blocked (Blacklisted Hardware)';
      chkBlacklist.innerHTML = '<span class="text-red-500 font-bold">&times;</span><span class="text-red-700">Blacklist Validation: REJECTED</span>';
      return false;
    } else {
      chkBlacklist.innerHTML = '<span class="text-emerald-500 font-bold">&check;</span><span class="text-slate-700">Blacklist Registry Verified Clear</span>';
    }

    // 2. PeopleSoft Financial Standing Check
    if (state.peopleSoftStatus === 'On Hold') {
      validationBanner.className = 'rounded-lg p-4 border flex items-start gap-3 bg-red-50 border-red-300 text-red-900';
      bannerIcon.className = 'w-5 h-5 flex-shrink-0 text-red-600 mt-0.5';
      bannerIcon.innerHTML = '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z"/>';
      bannerTitle.textContent = 'Financial Hold: Account delinquent in PeopleSoft';
      bannerDesc.textContent = 'Cached financial authorization expired (>14 days) or account placed on delinquency hold. Please contact Oceaneering Finance.';
      validationBanner.classList.remove('hidden');
      submitBtn.disabled = true;
      submitBtn.classList.add('opacity-50', 'cursor-not-allowed');
      submitText.textContent = 'Blocked (ERP Financial Hold)';
      chkPeoplesoft.innerHTML = '<span class="text-red-500 font-bold">&times;</span><span class="text-red-700">PeopleSoft Standing: HOLD</span>';
      return false;
    } else {
      chkPeoplesoft.innerHTML = `<span class="text-emerald-500 font-bold">&check;</span><span class="text-slate-700">PeopleSoft Standing: ${state.peopleSoftStatus}</span>`;
    }

    // 3. Anti-Collision Date Window Check (UX Best Practice #2)
    const isScheduled = document.querySelector('input[name="activation-type"][value="scheduled"]').checked;
    if (isScheduled) {
      const startDate = document.getElementById('input-start-date').value;
      const endDate = document.getElementById('input-end-date').value;
      timelineDates.textContent = `${startDate.replace('T', ' ')} to ${endDate.replace('T', ' ')}`;
      
      // Collision overlap check with existing active period (e.g. 2025-05-01 through 2025-06-30)
      if (imei === '300234063904810' && startDate >= '2025-05-01' && startDate <= '2025-06-30') {
        validationBanner.className = 'rounded-lg p-4 border flex items-start gap-3 bg-amber-50 border-amber-300 text-amber-900';
        bannerIcon.className = 'w-5 h-5 flex-shrink-0 text-amber-600 mt-0.5';
        bannerIcon.innerHTML = '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"/>';
        bannerTitle.textContent = 'Selected date range overlaps with an existing active period';
        bannerDesc.textContent = 'Anti-collision error: Receiver 300234063904810 currently has an active entitlement through 2025-06-30. Extensions must begin contiguously at 2025-07-01 00:00 UTC.';
        validationBanner.classList.remove('hidden');
        
        timelineIcon.className = 'w-2.5 h-2.5 rounded-full bg-amber-500 animate-ping';
        timelineLabel.textContent = 'Timeline Collision: Direct Overlap Detected';
        timelineLabel.className = 'text-amber-800 font-bold';
        timelineDescription.textContent = 'Range collides with active entitlement (ends 2025-06-30 23:59 UTC). Please pick contiguous start date 2025-07-01 00:00 UTC.';

        submitBtn.disabled = true;
        submitBtn.classList.add('opacity-50', 'cursor-not-allowed');
        submitText.textContent = 'Collision Detected (Blocked)';
        chkCollision.innerHTML = '<span class="text-amber-500 font-bold">!</span><span class="text-amber-700">Anti-Collision Window: OVERLAP</span>';
        return false;
      } else {
        timelineIcon.className = 'w-2.5 h-2.5 rounded-full bg-emerald-500';
        timelineLabel.textContent = 'Timeline Collision Analysis: Contiguous / Clear';
        timelineLabel.className = 'text-slate-700 font-semibold';
        timelineDescription.textContent = 'Dates validated contiguously. Safe to dispatch without coverage blackout or duplicate invoicing.';
      }
    }

    chkCollision.innerHTML = '<span class="text-emerald-500 font-bold">&check;</span><span class="text-slate-700">Anti-Collision Window Clear</span>';
    validationBanner.classList.add('hidden');
    submitBtn.disabled = false;
    submitBtn.classList.remove('opacity-50', 'cursor-not-allowed');
    submitText.textContent = 'Confirm & Provision Entitlement';
    return true;
  }

  // Handle Submission
  function handleActivationSubmission() {
    if (!validateFormState()) return;

    const submitBtn = document.getElementById('btn-submit-activation');
    const spinner = document.getElementById('submit-spinner');
    const imei = document.getElementById('input-imei').value;
    const imo = document.getElementById('select-vessel').value;
    const vesselName = document.getElementById('select-vessel').options[document.getElementById('select-vessel').selectedIndex].text.split('—')[1].trim();
    const provider = document.querySelector('input[name="provider"]:checked').value;
    const isFoc = document.getElementById('input-foc-toggle').checked;
    const isScheduled = document.querySelector('input[name="activation-type"][value="scheduled"]').checked;
    const guid = document.getElementById('summary-guid').textContent;

    spinner.classList.remove('hidden');
    submitBtn.disabled = true;

    setTimeout(() => {
      spinner.classList.add('hidden');
      submitBtn.disabled = false;

      const status = isScheduled ? 'Scheduled' : 'Active';
      const startUtc = isScheduled ? document.getElementById('input-start-date').value.replace('T', ' ') : new Date().toISOString().replace('T', ' ').substring(0, 16);
      const endUtc = isFoc 
        ? new Date(Date.now() + 24 * 3600 * 1000).toISOString().replace('T', ' ').substring(0, 16)
        : (isScheduled ? document.getElementById('input-end-date').value.replace('T', ' ') : '2025-12-31 23:59');

      const newRecord = {
        id: `REC-${Date.now().toString().slice(-4)}`,
        imei,
        vessel: `${vesselName} (IMO ${imo})`,
        imo,
        provider,
        startUtc,
        endUtc,
        status,
        isFoc,
        daysRemaining: isFoc ? 1 : (isScheduled ? 180 : 30)
      };

      state.receivers.unshift(newRecord);

      state.billingQueue.unshift({
        guid,
        imei,
        amount: isFoc ? 0.00 : 485.00,
        status: 'Synced',
        createdUtc: new Date().toISOString().replace('T', ' ').substring(0, 16) + ' UTC'
      });

      addAuditLog('Activation', imei, {
        action: isFoc ? '24h FOC Promotional Activation' : 'Full Entitlement Activation',
        vessel: vesselName,
        imo,
        provider,
        status,
        guid,
        actor: state.currentRole === 'KAM' ? 'e.rostova@oceaneering.com' : 'd.vance@oceanfleet.com'
      });

      showToast(`Receiver IMEI ${imei} successfully provisioned to status '${status}'. Billing queued with GUID.`, 'success');
      renderFleetTable();
      renderBillingQueue();
      renderAuditLogs();
      setWizardStep(1);
      switchScreen('screen-activation-dashboard');
    }, 900);
  }

  // Prepare Contiguous Extension (Gherkin Scenario)
  function prepareContiguousExtension(imei) {
    switchScreen('screen-activation-wizard');
    document.getElementById('input-imei').value = imei;
    const schedRadio = document.querySelector('input[name="activation-type"][value="scheduled"]');
    schedRadio.checked = true;
    schedRadio.dispatchEvent(new Event('change'));

    document.getElementById('input-start-date').value = '2025-07-01T00:00';
    document.getElementById('input-end-date').value = '2025-12-31T23:59';

    setWizardStep(2);
    validateFormState();
    showToast(`Prepared contiguous renewal extension for IMEI ${imei}. Anti-collision checks verified.`, 'info');
  }

  // Render Customer Master & Admin Screen
  function renderCustomerAdmin() {
    const userTbody = document.getElementById('user-roster-body');
    userTbody.innerHTML = '';

    state.users.forEach(u => {
      const tr = document.createElement('tr');
      tr.className = 'hover:bg-slate-50 transition';
      const statusBadge = u.status.includes('Pending')
        ? '<span class="px-2 py-0.5 rounded font-bold bg-amber-100 text-amber-800 text-[11px]">Pending Invitation</span>'
        : '<span class="px-2 py-0.5 rounded font-bold bg-emerald-100 text-emerald-800 text-[11px]">&check; Entra ID SSO</span>';

      tr.innerHTML = `
        <td class="p-3">
          <div class="font-bold text-slate-900">${u.name}</div>
          <div class="text-slate-500 font-mono text-[11px]">${u.email}</div>
        </td>
        <td class="p-3 font-medium text-slate-700">${u.role}</td>
        <td class="p-3">${statusBadge}</td>
        <td class="p-3 text-right">
          <button type="button" class="text-xs text-blue-600 hover:underline min-h-[36px]">Manage RBAC</button>
        </td>
      `;
      userTbody.appendChild(tr);
    });
  }

  function setupCustomerAdmin() {
    const inviteModal = document.getElementById('modal-invite-user');
    const openInviteBtn = document.getElementById('btn-open-invite-modal');
    const closeInviteBtn = document.getElementById('btn-close-invite-modal');
    const cancelInviteBtn = document.getElementById('btn-cancel-invite');
    const inviteForm = document.getElementById('form-invite-user');
    const savePricingBtn = document.getElementById('btn-save-pricing');
    const selectTier = document.getElementById('select-pricing-tier');
    const displayTier = document.getElementById('display-assigned-tier');
    const summaryTier = document.getElementById('summary-pricing-tier');

    openInviteBtn.addEventListener('click', () => inviteModal.classList.remove('hidden'));
    closeInviteBtn.addEventListener('click', () => inviteModal.classList.add('hidden'));
    cancelInviteBtn.addEventListener('click', () => inviteModal.classList.add('hidden'));

    inviteForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const name = document.getElementById('invite-name').value;
      const email = document.getElementById('invite-email').value;
      const role = document.getElementById('invite-role').value;

      state.users.push({
        name,
        email,
        role,
        status: 'Pending Invitation Acceptance'
      });

      renderCustomerAdmin();
      inviteModal.classList.add('hidden');
      showToast(`Azure Entra B2B Invitation dispatched to ${email}.`, 'success');
    });

    savePricingBtn.addEventListener('click', () => {
      state.currentPricingTier = selectTier.value;
      displayTier.textContent = selectTier.value;
      summaryTier.textContent = selectTier.value.split('(')[0];
      showToast(`Assigned pricing catalog updated to: ${selectTier.value}`, 'success');
    });

    // PeopleSoft Simulation Triggers
    document.getElementById('sim-ps-good').addEventListener('click', () => updatePeopleSoftStanding('Active - Good Standing'));
    document.getElementById('sim-ps-tolerated').addEventListener('click', () => updatePeopleSoftStanding('Tolerated (Cached 8d ago)'));
    document.getElementById('sim-ps-hold').addEventListener('click', () => updatePeopleSoftStanding('On Hold'));
  }

  function updatePeopleSoftStanding(status) {
    state.peopleSoftStatus = status;
    const badge = document.getElementById('badge-peoplesoft-standing');
    const headerPill = document.getElementById('erp-health-pill');
    const headerLabel = document.getElementById('erp-health-label');

    if (status === 'Active - Good Standing') {
      badge.className = 'px-2.5 py-1 rounded text-xs font-bold bg-emerald-100 text-emerald-800 border border-emerald-300';
      badge.textContent = 'Active - Good Standing';
      headerPill.className = 'hidden sm:flex items-center gap-2 text-xs px-2.5 py-1 rounded-full border bg-emerald-950/60 border-emerald-500/40 text-emerald-300 font-medium';
      headerLabel.textContent = 'PeopleSoft: Good Standing';
    } else if (status === 'Tolerated (Cached 8d ago)') {
      badge.className = 'px-2.5 py-1 rounded text-xs font-bold bg-amber-100 text-amber-800 border border-amber-300';
      badge.textContent = 'Tolerated (Cached 8d ago)';
      headerPill.className = 'hidden sm:flex items-center gap-2 text-xs px-2.5 py-1 rounded-full border bg-amber-950/60 border-amber-500/40 text-amber-300 font-medium';
      headerLabel.textContent = 'PeopleSoft: Tolerated Cache (8d)';
    } else {
      badge.className = 'px-2.5 py-1 rounded text-xs font-bold bg-red-100 text-red-800 border border-red-300';
      badge.textContent = 'Financial Hold: Delinquent';
      headerPill.className = 'hidden sm:flex items-center gap-2 text-xs px-2.5 py-1 rounded-full border bg-red-950/60 border-red-500/40 text-red-300 font-medium';
      headerLabel.textContent = 'PeopleSoft: Financial Hold';
    }

    validateFormState();
    showToast(`PeopleSoft ERP simulation state changed to: ${status}`, 'info');
  }

  // Render Audit Trail & Billing Queue
  function renderAuditLogs(actionFilter = 'all', textQuery = '') {
    const tbody = document.getElementById('audit-log-body');
    tbody.innerHTML = '';

    const filtered = state.auditLogs.filter(l => {
      if (actionFilter !== 'all' && l.action !== actionFilter) return false;
      if (textQuery) {
        const q = textQuery.toLowerCase();
        return l.action.toLowerCase().includes(q) ||
               l.actor.toLowerCase().includes(q) ||
               l.target.includes(q);
      }
      return true;
    });

    filtered.forEach(item => {
      const tr = document.createElement('tr');
      tr.className = 'hover:bg-slate-50 cursor-pointer transition';
      tr.innerHTML = `
        <td class="p-3 text-slate-500">${item.timestamp}</td>
        <td class="p-3 font-semibold text-slate-800">${item.action}</td>
        <td class="p-3 text-slate-600 truncate max-w-[140px]" title="${item.actor}">${item.actor}</td>
        <td class="p-3 font-bold text-slate-700">${item.target}</td>
        <td class="p-3 text-right">
          <button type="button" class="px-2 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded text-[11px] min-h-[30px]">Diff</button>
        </td>
      `;
      tr.addEventListener('click', () => {
        document.getElementById('diff-transaction-id').textContent = item.id;
        document.getElementById('payload-diff-viewer').textContent = JSON.stringify(item.stateDiff, null, 2);
      });
      tbody.appendChild(tr);
    });
  }

  function renderBillingQueue() {
    const tbody = document.getElementById('billing-queue-body');
    tbody.innerHTML = '';

    state.billingQueue.forEach(item => {
      const tr = document.createElement('tr');
      tr.className = 'hover:bg-slate-50 transition';
      const statusTag = item.status === 'Synced'
        ? '<span class="px-2 py-0.5 rounded font-bold bg-emerald-100 text-emerald-800 text-[11px]">&check; Synced</span>'
        : '<span class="px-2 py-0.5 rounded font-bold bg-amber-100 text-amber-800 text-[11px]">Pending Retry</span>';

      tr.innerHTML = `
        <td class="p-3 font-mono text-slate-700 truncate max-w-[180px]" title="${item.guid}">${item.guid}</td>
        <td class="p-3 font-mono font-medium text-slate-800">${item.imei}</td>
        <td class="p-3 font-bold text-slate-900">$${item.amount.toFixed(2)}</td>
        <td class="p-3">${statusTag}</td>
        <td class="p-3 text-right">
          <button type="button" class="btn-retry-billing px-3 py-1.5 text-xs font-semibold rounded bg-slate-900 hover:bg-slate-800 text-white min-h-[38px]" data-guid="${item.guid}" ${item.status === 'Synced' ? 'disabled style="opacity:0.4"' : ''}>
            ${item.status === 'Synced' ? 'Synced (200 OK)' : 'Retry Staged Replay'}
          </button>
        </td>
      `;
      tbody.appendChild(tr);
    });

    tbody.querySelectorAll('.btn-retry-billing').forEach(btn => {
      btn.addEventListener('click', (e) => {
        const guid = e.currentTarget.getAttribute('data-guid');
        const item = state.billingQueue.find(b => b.guid === guid);
        if (!item || item.status === 'Synced') return;

        btn.textContent = 'Calling ERP...';
        setTimeout(() => {
          item.status = 'Synced';
          renderBillingQueue();
          addAuditLog('Billing Sync', item.imei, {
            event: 'Idempotent ERP Replay 200 OK',
            guid: item.guid,
            amount: item.amount
          });
          showToast(`ERP Replay success: Transaction ${guid} synced to PeopleSoft general ledger.`, 'success');
        }, 750);
      });
    });
  }

  function setupAuditScreen() {
    const actionSelect = document.getElementById('filter-audit-action');
    const searchInput = document.getElementById('input-audit-search');

    actionSelect.addEventListener('change', () => {
      renderAuditLogs(actionSelect.value, searchInput.value);
    });

    searchInput.addEventListener('input', () => {
      renderAuditLogs(actionSelect.value, searchInput.value);
    });

    // Hourly Background Timer Trigger Simulation per Gherkin
    document.getElementById('btn-run-hourly-timer').addEventListener('click', () => {
      const focItems = state.receivers.filter(r => r.isFoc && r.status === 'Active');
      if (focItems.length > 0) {
        focItems.forEach(item => {
          item.status = 'Expired';
          addAuditLog('FOC Auto-Expiry', item.imei, {
            event: 'Hourly automated trial expiration',
            duration_capped_hours: 24,
            satellite_downstream: 'Deactivated'
          });
        });
        renderFleetTable();
        renderAuditLogs();
        showToast(`Hourly timer executed: ${focItems.length} expired FOC trial(s) deactivated across satellite vendors.`, 'warning');
      } else {
        showToast('Hourly timer ran: No expired FOC trials requiring deactivation.', 'info');
      }
    });
  }

  function addAuditLog(action, target, stateDiff) {
    state.auditLogs.unshift({
      id: `TX-${Math.floor(1000 + Math.random() * 9000)}`,
      timestamp: new Date().toISOString().replace('T', ' ').substring(0, 19) + ' UTC',
      action,
      actor: state.currentRole === 'KAM' ? 'e.rostova@oceaneering.com' : 'd.vance@oceanfleet.com',
      ip: '198.51.100.44',
      target,
      stateDiff
    });
    renderAuditLogs();
  }

  // Persona Role Switcher (KAM Elena Rostova vs Customer Admin Capt. David Vance)
  function setupPersonaSwitcher() {
    const btnKam = document.getElementById('btn-role-kam');
    const btnCust = document.getElementById('btn-role-customer');
    const focToggleContainer = document.getElementById('foc-toggle-container');
    const focRoleNotice = document.getElementById('foc-role-notice');
    const focCheckbox = document.getElementById('input-foc-toggle');

    btnKam.addEventListener('click', () => {
      state.currentRole = 'KAM';
      btnKam.className = 'px-2.5 py-1 rounded font-medium transition text-white bg-blue-600 shadow-sm';
      btnCust.className = 'px-2.5 py-1 rounded font-medium text-slate-300 hover:text-white transition';
      focCheckbox.disabled = false;
      focRoleNotice.textContent = 'Enabling FOC sets an immutable 24-hour expiration window from UTC now. KAM Authorized.';
      focToggleContainer.classList.remove('opacity-50', 'pointer-events-none');
      showToast('Switched persona to: Elena Rostova (Oceaneering KAM)', 'info');
    });

    btnCust.addEventListener('click', () => {
      state.currentRole = 'CUSTOMER';
      btnCust.className = 'px-2.5 py-1 rounded font-medium transition text-white bg-blue-600 shadow-sm';
      btnKam.className = 'px-2.5 py-1 rounded font-medium text-slate-300 hover:text-white transition';
      focCheckbox.checked = false;
      focCheckbox.disabled = true;
      focCheckbox.dispatchEvent(new Event('change'));
      focRoleNotice.textContent = 'Standard customer accounts cannot issue FOC Trials (Restricted to Key Account Managers).';
      focToggleContainer.classList.add('opacity-50', 'pointer-events-none');
      showToast('Switched persona to: Captain David Vance (Customer Admin)', 'info');
    });
  }

  // Cross-Tenant 403 Boundary Defense Simulation Modal
  function setupCrossTenantModal() {
    const btn = document.getElementById('btn-simulate-cross-tenant');
    const modal = document.getElementById('modal-403-security');
    const closeBtn = document.getElementById('btn-close-403-modal');

    btn.addEventListener('click', () => modal.classList.remove('hidden'));
    closeBtn.addEventListener('click', () => modal.classList.add('hidden'));
  }

  // App Initialization
  document.addEventListener('DOMContentLoaded', () => {
    setupNavigation();
    setupDensityControls();
    setupFleetFilters();
    setupActivationWizard();
    setupCustomerAdmin();
    setupAuditScreen();
    setupPersonaSwitcher();
    setupCrossTenantModal();

    // Initial Render Passes
    renderFleetTable();
    renderCustomerAdmin();
    renderAuditLogs();
    renderBillingQueue();
    validateFormState();
  });
})();