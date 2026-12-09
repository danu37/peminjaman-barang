(() => {
  const token = localStorage.getItem('api_token');
  let currentUser = null;
  try {
    currentUser = JSON.parse(localStorage.getItem('current_user') || 'null');
  } catch {
    localStorage.removeItem('api_token');
    localStorage.removeItem('current_user');
  }
  if (!token || !currentUser || typeof currentUser !== 'object') {
    window.location.replace('login.html');
    return;
  }
  if (currentUser.role !== 'admin') {
    window.location.replace('dashboard.html');
    return;
  }

  // Fallback Code 39 map bila CDN JsBarcode offline
  const CODE39_MAP = {
    '0': 'nnnwwnwnn', '1': 'wnnwnnnnw', '2': 'nnwwnnnnw', '3': 'wnwwnnnnn',
    '4': 'nnnwwnnnw', '5': 'wnnwwnnnn', '6': 'nnwwwnnnn', '7': 'nnnwnnwnw',
    '8': 'wnnwnnwnn', '9': 'nnwwnnwnn', 'A': 'wnnnnwnnw', 'B': 'nnwnnwnnw',
    'C': 'wnwnnwnnn', 'D': 'nnnnwwnnw', 'E': 'wnnnwwnnn', 'F': 'nnwnwwnnn',
    'G': 'nnnnnwwnw', 'H': 'wnnnnwwnn', 'I': 'nnwnnwwnn', 'J': 'nnnnwwwnn',
    'K': 'wnnnnnnww', 'L': 'nnwnnnnww', 'M': 'wnwnnnnwn', 'N': 'nnnnwnnww',
    'O': 'wnnnwnnwn', 'P': 'nnwnwnnwn', 'Q': 'nnnnnnwww', 'R': 'wnnnnnwwn',
    'S': 'nnwnnnwwn', 'T': 'nnnnwnwwn', 'U': 'wwnnnnnnw', 'V': 'nwwnnnnnw',
    'W': 'wwwnnnnnn', 'X': 'nwnnwnnnw', 'Y': 'wwnnwnnnn', 'Z': 'nwwnwnnnn',
    '-': 'nwnnnnwnw', '.': 'wwnnnnwnn', ' ': 'nwwnnnwnn', '$': 'nwnwnwnnn',
    '/': 'nwnwnnnwn', '+': 'nwnnnwnwn', '%': 'nnnwnwnwn', '*': 'nwnnwnwnn',
  };

  const state = {
    section: 'barang',
    barangPage: 1,
    peminjamanPage: 1,
    pengembalianPage: 1,
    usersPage: 1,
    reportType: 'peminjaman',
    categories: [],
    barangCache: new Map(),
    kategoriCache: new Map(),
    userCache: new Map(),
    peminjamanCache: new Map(),
    activeReturnLoan: null,
    activeLabelItem: null,
  };

  const SECTION_META = {
    dashboard: { title: 'Dashboard Admin', subtitle: 'Ringkasan statistik inventaris, grafik peminjaman, dan aktivitas terbaru.', breadcrumb: ['Admin', 'Utama', 'Dashboard'] },
    barang: { title: 'Inventaris Barang & Barcode', subtitle: 'Kelola stok, tambah barang baru, generate dan cetak label barcode.', breadcrumb: ['Admin', 'Inventaris', 'Barang & Barcode'] },
    kategori: { title: 'Manajemen Kategori', subtitle: 'Atur kategori inventaris agar pencarian dan laporan lebih rapi.', breadcrumb: ['Admin', 'Inventaris', 'Kategori'] },
    peminjaman: { title: 'Transaksi Peminjaman', subtitle: 'Setujui, tolak, atau proses pengembalian transaksi peminjaman.', breadcrumb: ['Admin', 'Transaksi', 'Peminjaman'] },
    pengembalian: { title: 'Riwayat Pengembalian', subtitle: 'Pantau barang yang telah kembali beserta keterlambatan dan denda.', breadcrumb: ['Admin', 'Transaksi', 'Pengembalian'] },
    pengguna: { title: 'Manajemen Pengguna', subtitle: 'Tambah dan kelola akun Admin, Petugas, maupun Peminjam.', breadcrumb: ['Admin', 'Sistem', 'Pengguna'] },
    laporan: { title: 'Laporan & Log Aktivitas', subtitle: 'Tinjau laporan peminjaman, inventaris, keterlambatan, dan log sistem.', breadcrumb: ['Admin', 'Sistem', 'Laporan & Log'] },
    database: { title: 'Backup & Restore Database', subtitle: 'Buat cadangan penuh database (.sql) dan pulihkan data secara aman.', breadcrumb: ['Admin', 'Sistem', 'Backup & Restore'] },
  };

  // Helpers
  function escapeHtml(value) {
    return String(value ?? '').replace(/[&<>"']/g, (c) => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
    }[c]));
  }

  function formatRupiah(num) {
    return 'Rp' + Number(num || 0).toLocaleString('id-ID');
  }

  function todayIso() {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }

  function showToast(message, type = 'success') {
    const container = document.getElementById('toast-container');
    if (!container) return;
    const toast = document.createElement('div');
    const isErr = type === 'error';
    toast.className = `pointer-events-auto flex items-start gap-2.5 rounded-2xl border px-4 py-3 text-sm font-medium shadow-lg transition-all duration-200 ${
      isErr ? 'border-rose-200 bg-rose-50 text-rose-800' : 'border-emerald-200 bg-white text-slate-800'
    }`;
    const icon = isErr
      ? '<svg class="mt-0.5 h-5 w-5 shrink-0 text-rose-600" viewBox="0 0 20 20" fill="currentColor"><path fill-rule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.28 7.22a.75.75 0 00-1.06 1.06L8.94 10l-1.72 1.72a.75.75 0 101.06 1.06L10 11.06l1.72 1.72a.75.75 0 101.06-1.06L11.06 10l1.72-1.72a.75.75 0 00-1.06-1.06L10 8.94 8.28 7.22z" clip-rule="evenodd"/></svg>'
      : '<svg class="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" viewBox="0 0 20 20" fill="currentColor"><path fill-rule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.857-9.809a.75.75 0 00-1.214-.882l-3.483 4.79-1.88-1.88a.75.75 0 10-1.06 1.061l2.5 2.5a.75.75 0 001.137-.089l4-5.5z" clip-rule="evenodd"/></svg>';
    toast.innerHTML = `${icon}<span class="flex-1 leading-snug">${escapeHtml(message)}</span>`;
    container.appendChild(toast);
    setTimeout(() => {
      toast.classList.add('opacity-0', 'translate-x-2');
      setTimeout(() => toast.remove(), 220);
    }, 3400);
  }

  function openModal(id) {
    const el = document.getElementById(id);
    if (!el) return;
    el.classList.remove('hidden');
    el.classList.add('flex');
  }

  function closeModal(id) {
    const el = document.getElementById(id);
    if (!el) return;
    el.classList.add('hidden');
    el.classList.remove('flex');
  }

  function confirmAction(title, message, onConfirm, opts = {}) {
    document.getElementById('confirm-title').textContent = title;
    document.getElementById('confirm-message').textContent = message;
    const okBtn = document.getElementById('confirm-ok-btn');
    const newBtn = okBtn.cloneNode(true);
    newBtn.textContent = opts.okText || 'Ya, Hapus';
    newBtn.className = opts.okClass || 'rounded-xl bg-rose-600 px-4 py-2 text-sm font-semibold text-white hover:bg-rose-700';
    okBtn.parentNode.replaceChild(newBtn, okBtn);
    newBtn.addEventListener('click', async () => {
      newBtn.disabled = true;
      try {
        await onConfirm();
        closeModal('modal-confirm');
      } finally {
        newBtn.disabled = false;
      }
    });
    openModal('modal-confirm');
  }

  function renderBarcodeSvg(svgEl, code, opts = {}) {
    if (!svgEl) return;
    const value = String(code || '').trim();
    if (!value) {
      svgEl.innerHTML = '';
      svgEl.removeAttribute('width');
      svgEl.removeAttribute('height');
      return;
    }

    const height = opts.height || 44;
    const barWidth = opts.width || 1.6;
    const displayValue = opts.displayValue !== undefined ? opts.displayValue : false;

    if (typeof window.JsBarcode === 'function') {
      try {
        window.JsBarcode(svgEl, value, {
          format: 'CODE128',
          lineColor: '#0f172a',
          background: '#ffffff',
          width: barWidth,
          height,
          displayValue,
          fontSize: 12,
          margin: opts.margin ?? 4,
        });
        return;
      } catch {
        // Lanjut ke fallback Code 39
      }
    }

    // Fallback SVG Code 39 murni
    const sanitized = `*${value.toUpperCase().replace(/[^0-9A-Z\-. $/+%]/g, '-')}*`;
    const narrow = Math.max(1, barWidth);
    const wide = narrow * 2.5;
    let x = 6;
    const rects = [];
    for (let c = 0; c < sanitized.length; c++) {
      const pattern = CODE39_MAP[sanitized[c]] || CODE39_MAP['-'];
      for (let i = 0; i < pattern.length; i++) {
        const w = pattern[i] === 'w' ? wide : narrow;
        if (i % 2 === 0) {
          rects.push(`<rect x="${x}" y="4" width="${w}" height="${height}" fill="#0f172a"/>`);
        }
        x += w;
      }
      x += narrow;
    }
    const totalW = Math.ceil(x + 6);
    const totalH = height + 8;
    svgEl.setAttribute('viewBox', `0 0 ${totalW} ${totalH}`);
    svgEl.setAttribute('width', String(totalW));
    svgEl.setAttribute('height', String(totalH));
    svgEl.innerHTML = `<rect width="${totalW}" height="${totalH}" fill="#ffffff"/>${rects.join('')}`;
  }

  function badgeKondisi(kondisi) {
    if (kondisi === 'baik') return '<span class="inline-flex items-center rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700 ring-1 ring-emerald-600/20">Baik</span>';
    if (kondisi === 'rusak ringan') return '<span class="inline-flex items-center rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-semibold text-amber-700 ring-1 ring-amber-600/20">Rusak Ringan</span>';
    return '<span class="inline-flex items-center rounded-full bg-rose-50 px-2.5 py-0.5 text-xs font-semibold text-rose-700 ring-1 ring-rose-600/20">Rusak Berat</span>';
  }

  function badgeStatusPinjam(status) {
    return UI.badgeStatusPinjam(status);
  }

  function renderPagination(elId, pagination, onPage) {
    const container = document.getElementById(elId);
    if (!container || !pagination) return;
    const { page, per_page, total } = pagination;
    const totalPages = Math.max(1, Math.ceil(total / per_page));
    const start = total === 0 ? 0 : (page - 1) * per_page + 1;
    const end = Math.min(total, page * per_page);
    container.innerHTML = `
      <span>Menampilkan <strong>${start}–${end}</strong> dari <strong>${total}</strong> data</span>
      <div class="flex items-center gap-1.5">
        <button type="button" data-pg-prev class="rounded-lg border border-slate-200 px-2.5 py-1 font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-40" ${page <= 1 ? 'disabled' : ''}>Sebelumnya</button>
        <span class="px-2 font-semibold text-slate-700">Hal ${page} / ${totalPages}</span>
        <button type="button" data-pg-next class="rounded-lg border border-slate-200 px-2.5 py-1 font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-40" ${page >= totalPages ? 'disabled' : ''}>Berikutnya</button>
      </div>
    `;
    container.querySelector('[data-pg-prev]')?.addEventListener('click', () => onPage(page - 1));
    container.querySelector('[data-pg-next]')?.addEventListener('click', () => onPage(page + 1));
  }

  function renderActionMenu(items) {
    return `
      <div class="relative inline-block text-left" data-action-menu>
        <button type="button" data-action-toggle class="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 transition hover:border-emerald-300 hover:bg-slate-50">
          <span>Aksi</span>
          <svg class="h-3.5 w-3.5 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M19.5 8.25l-7.5 7.5-7.5-7.5"/></svg>
        </button>
        <div data-action-panel class="absolute right-0 z-30 mt-1.5 hidden w-44 rounded-xl border border-slate-200 bg-white p-1.5 text-left shadow-lg">
          ${items.map((it) => `
            <button type="button" ${it.attr} class="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold transition ${it.danger ? 'text-red-600 hover:bg-red-50' : 'text-slate-700 hover:bg-slate-50'}">
              ${escapeHtml(it.label)}
            </button>
          `).join('')}
        </div>
      </div>
    `;
  }

  function closeAllActionMenus(exceptPanel = null) {
    document.querySelectorAll('[data-action-panel]').forEach((p) => {
      if (p !== exceptPanel) p.classList.add('hidden');
    });
  }

  document.addEventListener('click', (e) => {
    const toggle = e.target.closest('[data-action-toggle]');
    if (toggle) {
      e.stopPropagation();
      const panel = toggle.parentElement?.querySelector('[data-action-panel]');
      const willOpen = panel?.classList.contains('hidden');
      closeAllActionMenus(panel);
      panel?.classList.toggle('hidden', !willOpen);
      return;
    }
    if (!e.target.closest('[data-action-panel]')) {
      closeAllActionMenus();
    }
  });

  // Sidebar & Profil (dikelola oleh AppLayout bersama)
  let layoutCtrl = null;
  let periodChart = null;
  let statusChart = null;
  function initShell() {
    layoutCtrl = AppLayout.init({
      user: currentUser,
      allowedSections: Object.keys(SECTION_META),
      defaultSection: 'dashboard',
      onNavigate: (sec) => switchSection(sec),
      onLogout: async () => {
        try { await api('/logout', { method: 'POST' }); } catch {}
        localStorage.removeItem('api_token');
        localStorage.removeItem('current_user');
        window.location.replace('login.html');
      },
    });

    document.querySelectorAll('[data-close-modal]').forEach((btn) => {
      btn.addEventListener('click', () => closeModal(btn.dataset.closeModal));
    });

    document.querySelectorAll('[data-quick-nav]').forEach((btn) => {
      btn.addEventListener('click', () => layoutCtrl.navigate(btn.dataset.quickNav, { push: true }));
    });
  }

  function switchSection(section) {
    state.section = section;
    document.querySelectorAll('.nav-btn').forEach((btn) => {
      const active = btn.dataset.section === section;
      btn.className = `nav-btn flex w-full items-center justify-between rounded-xl px-3.5 py-2.5 text-left text-sm font-semibold transition ${
        active ? 'bg-white/15 text-white shadow-sm ring-1 ring-white/20 backdrop-blur-sm' : 'text-emerald-100/80 hover:bg-white/10 hover:text-white'
      }`;
    });

    ['dashboard', 'barang', 'kategori', 'peminjaman', 'pengembalian', 'pengguna', 'laporan', 'database'].forEach((name) => {
      document.getElementById(`section-${name}`)?.classList.toggle('hidden', name !== section);
    });

    const meta = SECTION_META[section] || SECTION_META.dashboard;
    AppLayout.setHeader(meta);

    if (section === 'dashboard') loadStats();
    if (section === 'barang') {
      loadBarang();
      if (document.getElementById('scanner-autofocus')?.checked) {
        setTimeout(() => document.getElementById('barang-scanner-input')?.focus(), 80);
      }
    }
    if (section === 'kategori') loadKategori();
    if (section === 'peminjaman') loadPeminjaman();
    if (section === 'pengembalian') loadPengembalian();
    if (section === 'pengguna') loadUsers();
    if (section === 'laporan') loadLaporan(state.reportType);
    if (section === 'database') loadBackups();
  }

  // Dashboard stats, charts, recent transactions & activity feed
  function renderAdminCharts(charts) {
    const periode = charts?.periode || [];
    const st = charts?.status || {};

    const pCanvas = document.getElementById('chart-admin-periode');
    const pEmpty = document.getElementById('chart-periode-empty');
    if (periodChart) { periodChart.destroy(); periodChart = null; }
    if (pCanvas && pEmpty) {
      if (!periode.length || typeof window.Chart !== 'function') {
        pCanvas.classList.add('hidden');
        pEmpty.classList.remove('hidden');
      } else {
        pCanvas.classList.remove('hidden');
        pEmpty.classList.add('hidden');
        periodChart = new window.Chart(pCanvas, {
          type: 'bar',
          data: {
            labels: periode.map((r) => r.label),
            datasets: [{
              label: 'Jumlah Peminjaman',
              data: periode.map((r) => Number(r.total || 0)),
              backgroundColor: '#047857',
              hoverBackgroundColor: '#065f46',
              borderRadius: 8,
              maxBarThickness: 36,
            }],
          },
          options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: { legend: { display: false } },
            scales: {
              y: { beginAtZero: true, ticks: { precision: 0, color: '#64748b' }, grid: { color: '#f1f5f9' } },
              x: { ticks: { color: '#64748b' }, grid: { display: false } },
            },
          },
        });
      }
    }

    const sCanvas = document.getElementById('chart-admin-status');
    const sEmpty = document.getElementById('chart-status-empty');
    const sLegend = document.getElementById('chart-status-legend');
    const statusItems = [
      { key: 'menunggu', label: 'Menunggu', color: '#d97706', val: Number(st.menunggu || 0) },
      { key: 'disetujui', label: 'Disetujui', color: '#2563eb', val: Number(st.disetujui || 0) },
      { key: 'ditolak', label: 'Ditolak', color: '#dc2626', val: Number(st.ditolak || 0) },
      { key: 'dikembalikan', label: 'Dikembalikan', color: '#16a34a', val: Number(st.dikembalikan || 0) },
    ];
    const totalSt = statusItems.reduce((acc, i) => acc + i.val, 0);

    if (sLegend) {
      sLegend.innerHTML = statusItems.map((i) => `
        <div class="flex items-center justify-between rounded-xl bg-slate-50 px-3 py-1.5">
          <span class="flex items-center gap-2 text-slate-600"><span class="h-2.5 w-2.5 rounded-full" style="background:${i.color}"></span>${i.label}</span>
          <strong class="font-bold text-slate-900">${i.val}</strong>
        </div>
      `).join('');
    }

    if (statusChart) { statusChart.destroy(); statusChart = null; }
    if (sCanvas && sEmpty) {
      if (!totalSt || typeof window.Chart !== 'function') {
        sCanvas.classList.add('hidden');
        sEmpty.classList.remove('hidden');
      } else {
        sCanvas.classList.remove('hidden');
        sEmpty.classList.add('hidden');
        statusChart = new window.Chart(sCanvas, {
          type: 'doughnut',
          data: {
            labels: statusItems.map((i) => i.label),
            datasets: [{
              data: statusItems.map((i) => i.val),
              backgroundColor: statusItems.map((i) => i.color),
              borderWidth: 2,
              borderColor: '#ffffff',
            }],
          },
          options: {
            responsive: true,
            maintainAspectRatio: false,
            cutout: '66%',
            plugins: { legend: { display: false } },
          },
        });
      }
    }
  }

  async function loadStats() {
    try {
      const res = await api('/dashboard');
      const s = res.data?.statistics || {};
      const setNum = (id, val) => {
        const el = document.getElementById(id);
        if (el) el.textContent = Number(val || 0).toLocaleString('id-ID');
      };
      setNum('stat-total-barang', s.total_barang);
      setNum('stat-stok-tersedia', s.stok_tersedia);
      setNum('stat-total-kategori', s.total_kategori);
      setNum('stat-barang-dipinjam', s.barang_dipinjam);
      setNum('stat-menunggu', s.menunggu);
      setNum('stat-disetujui', s.disetujui);
      setNum('stat-ditolak', s.ditolak);
      setNum('stat-total-pengembalian', s.total_pengembalian);
      setNum('stat-pengguna', s.total_pengguna);
      const dendaEl = document.getElementById('stat-denda');
      if (dendaEl) dendaEl.textContent = formatRupiah(s.total_denda || 0);

      const pendingBadge = document.getElementById('nav-pending-badge');
      if (pendingBadge) {
        const count = Number(s.menunggu || 0);
        pendingBadge.textContent = count;
        pendingBadge.classList.toggle('hidden', count <= 0);
      }

      renderAdminCharts(res.data?.charts);

      const loansWrap = document.getElementById('dash-recent-loans');
      const recentLoans = res.data?.recent_peminjaman || [];
      if (loansWrap) {
        loansWrap.innerHTML = recentLoans.length
          ? `<table class="w-full text-left text-xs sm:text-sm">
              <thead class="border-b border-slate-100 bg-slate-50/70 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                <tr><th class="px-4 py-2.5">Peminjam</th><th class="px-3 py-2.5">Barang</th><th class="px-3 py-2.5">Tanggal</th><th class="px-4 py-2.5 text-right">Status</th></tr>
              </thead>
              <tbody class="divide-y divide-slate-100">
                ${recentLoans.map((r) => `
                  <tr class="hover:bg-slate-50/70">
                    <td class="px-4 py-3 font-semibold text-slate-900">${escapeHtml(r.nama_lengkap)}</td>
                    <td class="px-3 py-3 text-slate-600">${escapeHtml(r.nama_barang)} <span class="text-xs text-slate-400">(${Number(r.jumlah || 1)})</span></td>
                    <td class="px-3 py-3 text-xs text-slate-500">${escapeHtml(r.tgl_pinjam)}</td>
                    <td class="px-4 py-3 text-right">${badgeStatusPinjam(r.status)}</td>
                  </tr>
                `).join('')}
              </tbody>
            </table>`
          : '<div class="px-5 py-10 text-center text-xs text-slate-400">Belum ada transaksi peminjaman tercatat.</div>';
      }

      const logsWrap = document.getElementById('dash-recent-logs');
      const recentLogs = res.data?.recent_aktivitas || [];
      if (logsWrap) {
        logsWrap.innerHTML = recentLogs.length
          ? recentLogs.map((l) => `
              <div class="py-3">
                <div class="flex items-center justify-between gap-2">
                  <span class="text-xs font-bold text-slate-800">${escapeHtml(l.nama_lengkap)}</span>
                  <span class="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-600">${escapeHtml(l.aktivitas)}</span>
                </div>
                <p class="mt-0.5 text-xs text-slate-500">${escapeHtml(l.keterangan || '-')}</p>
                <p class="mt-0.5 font-mono text-[10px] text-slate-400">${escapeHtml(l.waktu)}</p>
              </div>
            `).join('')
          : '<div class="py-10 text-center text-xs text-slate-400">Belum ada aktivitas tercatat.</div>';
      }
    } catch (e) {
      showToast(e.message, 'error');
    }
  }

  // Kategori
  async function loadKategori() {
    const tbody = document.getElementById('kategori-tbody');
    const search = document.getElementById('kategori-search')?.value.trim() || '';
    if (tbody) tbody.innerHTML = UI.renderSkeletonRows(4, 4);
    try {
      const qs = search ? `?search=${encodeURIComponent(search)}` : '';
      const res = await api(`/kategori${qs}`);
      const list = res.data || [];
      if (!search) {
        state.categories = list;
        // Sinkronkan dropdown filter & form barang
        const filterEl = document.getElementById('barang-filter-kategori');
        const formSelEl = document.getElementById('barang-kategori');
        const prevFilter = filterEl.value;
        const prevForm = formSelEl.value;

        filterEl.innerHTML = '<option value="">Semua Kategori</option>' +
          state.categories.map((k) => `<option value="${k.id_kategori}">${escapeHtml(k.nama_kategori)}</option>`).join('');
        formSelEl.innerHTML = '<option value="">Pilih Kategori...</option>' +
          state.categories.map((k) => `<option value="${k.id_kategori}">${escapeHtml(k.nama_kategori)}</option>`).join('');

        filterEl.value = prevFilter;
        formSelEl.value = prevForm;
      }

      state.kategoriCache.clear();
      list.forEach((k) => state.kategoriCache.set(Number(k.id_kategori), k));

      const footer = document.getElementById('kategori-footer');
      if (footer) footer.textContent = `Total ${list.length} kategori ditampilkan`;

      if (!tbody) return;
      if (!list.length) {
        tbody.innerHTML = UI.renderEmptyState(4, 'Tidak ada kategori ditemukan', search ? 'Coba kata kunci lain atau klik Reset Filter.' : 'Klik "Tambah Kategori" untuk membuat kategori pertama.');
        return;
      }
      tbody.innerHTML = list.map((k) => `
        <tr class="hover:bg-slate-50/70">
          <td class="px-5 py-3.5 font-semibold text-slate-900">${escapeHtml(k.nama_kategori)}</td>
          <td class="px-4 py-3.5 text-slate-500">${escapeHtml(k.deskripsi || '-')}</td>
          <td class="px-4 py-3.5"><span class="ds-badge ds-badge-neutral">${Number(k.jumlah_barang || 0)} barang</span></td>
          <td class="px-5 py-3.5 text-right">
            ${renderActionMenu([
              { label: 'Lihat Detail', attr: `data-detail-kategori="${k.id_kategori}"` },
              { label: 'Edit Kategori', attr: `data-edit-kategori="${k.id_kategori}"` },
              { label: 'Hapus Kategori', attr: `data-del-kategori="${k.id_kategori}"`, danger: true },
            ])}
          </td>
        </tr>
      `).join('');

      tbody.querySelectorAll('[data-detail-kategori]').forEach((b) => {
        b.addEventListener('click', () => { closeAllActionMenus(); openDetailKategoriModal(Number(b.dataset.detailKategori)); });
      });
      tbody.querySelectorAll('[data-edit-kategori]').forEach((b) => {
        b.addEventListener('click', () => { closeAllActionMenus(); openKategoriModal(state.kategoriCache.get(Number(b.dataset.editKategori))); });
      });
      tbody.querySelectorAll('[data-del-kategori]').forEach((b) => {
        b.addEventListener('click', () => {
          closeAllActionMenus();
          const kat = state.kategoriCache.get(Number(b.dataset.delKategori));
          confirmAction('Hapus Kategori', `Yakin ingin menghapus kategori "${kat?.nama_kategori}"?`, async () => {
            try {
              await api(`/kategori/${kat.id_kategori}`, { method: 'DELETE' });
              showToast('Kategori berhasil dihapus');
              await loadKategori();
              loadStats();
            } catch (e) { showToast(e.message, 'error'); }
          });
        });
      });
    } catch (e) {
      if (tbody) tbody.innerHTML = `<tr><td colspan="4" class="px-5 py-8 text-center text-red-600">${escapeHtml(e.message)}</td></tr>`;
      showToast(e.message, 'error');
    }
  }

  async function openDetailKategoriModal(id) {
    try {
      const res = await api(`/kategori/${id}`);
      const kat = res.data;
      const cached = state.kategoriCache.get(Number(id));
      document.getElementById('detail-kat-nama').textContent = kat.nama_kategori;
      document.getElementById('detail-kat-desk').textContent = kat.deskripsi || 'Tidak ada deskripsi.';
      document.getElementById('detail-kat-jumlah').textContent = `${Number(cached?.jumlah_barang ?? 0)} barang`;
      document.getElementById('detail-kat-btn-edit').onclick = () => {
        closeModal('modal-detail-kategori');
        openKategoriModal(kat);
      };
      document.getElementById('detail-kat-btn-items').onclick = () => {
        closeModal('modal-detail-kategori');
        document.getElementById('barang-filter-kategori').value = String(kat.id_kategori);
        state.barangPage = 1;
        layoutCtrl.navigate('barang', { push: true });
      };
      openModal('modal-detail-kategori');
    } catch (e) { showToast(e.message, 'error'); }
  }

  function openKategoriModal(kat = null) {
    document.getElementById('modal-kategori-title').textContent = kat ? 'Edit Kategori' : 'Tambah Kategori';
    document.getElementById('kategori-id').value = kat ? kat.id_kategori : '';
    document.getElementById('kategori-nama').value = kat ? kat.nama_kategori : '';
    document.getElementById('kategori-deskripsi').value = kat ? (kat.deskripsi || '') : '';
    openModal('modal-kategori');
  }

  // Barang & Barcode
  async function loadBarang() {
    const search = document.getElementById('barang-search').value.trim();
    const idKat = document.getElementById('barang-filter-kategori').value;
    const kondisi = document.getElementById('barang-filter-kondisi').value;
    const params = new URLSearchParams({ page: String(state.barangPage) });
    if (search) params.set('search', search);
    if (idKat) params.set('id_kategori', idKat);
    if (kondisi) params.set('kondisi', kondisi);

    const tbody = document.getElementById('barang-tbody');
    if (tbody) tbody.innerHTML = UI.renderSkeletonRows(6, 5);
    try {
      const res = await api(`/barang?${params.toString()}`);
      const items = res.data?.items || [];
      state.barangCache.clear();
      items.forEach((b) => state.barangCache.set(Number(b.id_barang), b));

      if (!items.length) {
        tbody.innerHTML = UI.renderEmptyState(6, 'Tidak ada barang ditemukan', 'Ubah filter pencarian atau klik "Tambah Barang" untuk menambahkan inventaris baru.');
        renderPagination('barang-pagination', res.data?.pagination, (p) => { state.barangPage = p; loadBarang(); });
        return;
      }

      tbody.innerHTML = items.map((b) => {
        const barcodeVal = b.barcode || b.kode_barang;
        const stokClass = Number(b.stok) <= 0 ? 'ds-badge-danger' : Number(b.stok) <= 3 ? 'ds-badge-warning' : 'ds-badge-neutral';
        return `
          <tr class="transition hover:bg-slate-50/70">
            <td class="px-4 py-2">
              <div class="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                <button type="button" data-detail-barang="${b.id_barang}" class="text-left text-[13px] font-bold text-slate-900 hover:text-emerald-700">${escapeHtml(b.nama_barang)}</button>
                <span class="font-mono text-[11px] font-semibold text-emerald-700">${escapeHtml(b.kode_barang)}</span>
              </div>
              ${b.keterangan ? `<p class="mt-0.5 max-w-xs truncate text-[11px] text-slate-400">${escapeHtml(b.keterangan)}</p>` : ''}
            </td>
            <td class="px-3.5 py-2 text-xs text-slate-600">${escapeHtml(b.nama_kategori)}</td>
            <td class="px-3.5 py-2">
              <button type="button" data-open-barcode="${b.id_barang}" title="Klik untuk perbesar &amp; cetak barcode" class="group inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-2 py-1 transition hover:border-emerald-400 hover:shadow-sm">
                <svg data-row-barcode="${escapeHtml(barcodeVal)}" class="h-5 max-w-[88px]"></svg>
                <span class="font-mono text-[10px] font-semibold text-slate-500 group-hover:text-emerald-700">${escapeHtml(barcodeVal)}</span>
              </button>
            </td>
            <td class="px-3.5 py-2">
              <span class="ds-badge ${stokClass}">${Number(b.stok)} unit</span>
            </td>
            <td class="px-4 py-3.5">${badgeKondisi(b.kondisi)}</td>
            <td class="px-5 py-3.5 text-right">
              ${renderActionMenu([
                { label: 'Lihat Detail', attr: `data-detail-barang="${b.id_barang}"` },
                { label: 'Label Barcode', attr: `data-open-barcode="${b.id_barang}"` },
                { label: 'Edit Barang', attr: `data-edit-barang="${b.id_barang}"` },
                { label: 'Hapus Barang', attr: `data-del-barang="${b.id_barang}"`, danger: true },
              ])}
            </td>
          </tr>
        `;
      }).join('');

      // Render SVG barcode di setiap baris
      tbody.querySelectorAll('[data-row-barcode]').forEach((svg) => {
        renderBarcodeSvg(svg, svg.dataset.rowBarcode, { height: 28, width: 1.25, margin: 2, displayValue: false });
      });

      tbody.querySelectorAll('[data-detail-barang]').forEach((btn) => {
        btn.addEventListener('click', () => { closeAllActionMenus(); openDetailBarangModal(Number(btn.dataset.detailBarang)); });
      });
      tbody.querySelectorAll('[data-open-barcode]').forEach((btn) => {
        btn.addEventListener('click', () => {
          closeAllActionMenus();
          const item = state.barangCache.get(Number(btn.dataset.openBarcode));
          if (item) openBarcodeLabelModal(item);
        });
      });
      tbody.querySelectorAll('[data-edit-barang]').forEach((btn) => {
        btn.addEventListener('click', () => {
          closeAllActionMenus();
          const item = state.barangCache.get(Number(btn.dataset.editBarang));
          if (item) openBarangModal(item);
        });
      });
      tbody.querySelectorAll('[data-del-barang]').forEach((btn) => {
        btn.addEventListener('click', () => {
          closeAllActionMenus();
          const item = state.barangCache.get(Number(btn.dataset.delBarang));
          confirmAction('Hapus Barang', `Yakin ingin menghapus "${item?.nama_barang}" (${item?.kode_barang})?`, async () => {
            try {
              await api(`/barang/${item.id_barang}`, { method: 'DELETE' });
              showToast('Barang berhasil dihapus');
              await loadBarang();
              loadStats();
            } catch (e) { showToast(e.message, 'error'); }
          });
        });
      });

      renderPagination('barang-pagination', res.data?.pagination, (p) => { state.barangPage = p; loadBarang(); });
    } catch (e) {
      tbody.innerHTML = `<tr><td colspan="6" class="px-5 py-8 text-center text-rose-600">${escapeHtml(e.message)}</td></tr>`;
    }
  }

  function updateModalBarcodePreview() {
    const kode = document.getElementById('barang-kode').value.trim();
    const barcode = document.getElementById('barang-barcode').value.trim();
    const effective = barcode || kode;
    const svg = document.getElementById('barang-barcode-preview');
    const caption = document.getElementById('barang-barcode-caption');
    renderBarcodeSvg(svg, effective, { height: 56, width: 1.8, displayValue: true });
    caption.textContent = effective
      ? `Nilai barcode: ${effective}${!barcode ? ' (otomatis dari Kode Barang)' : ''}`
      : 'Masukkan Kode Barang atau klik Generate Barcode untuk melihat preview';
  }

  function generateUniqueBarcode() {
    const rand = Math.floor(100000 + Math.random() * 900000);
    const now = new Date();
    const yy = String(now.getFullYear()).slice(-2);
    const mm = String(now.getMonth() + 1).padStart(2, '0');
    return `899${yy}${mm}${rand}`;
  }

  function suggestNextKodeBarang() {
    const suffix = String(Math.floor(100 + Math.random() * 900));
    return `BRG-${suffix}`;
  }

  function openBarangModal(item = null) {
    const errEl = document.getElementById('form-barang-error');
    errEl.classList.add('hidden');
    errEl.textContent = '';

    document.getElementById('modal-barang-title').textContent = item ? 'Edit Data Barang' : 'Tambah Barang Baru';
    document.getElementById('barang-id').value = item ? item.id_barang : '';
    document.getElementById('barang-kode').value = item ? item.kode_barang : suggestNextKodeBarang();
    document.getElementById('barang-kategori').value = item ? String(item.id_kategori) : (state.categories[0] ? String(state.categories[0].id_kategori) : '');
    document.getElementById('barang-nama').value = item ? item.nama_barang : '';
    document.getElementById('barang-stok').value = item ? String(item.stok) : '1';
    document.getElementById('barang-kondisi').value = item ? item.kondisi : 'baik';
    document.getElementById('barang-barcode').value = item ? (item.barcode || '') : generateUniqueBarcode();
    document.getElementById('barang-keterangan').value = item ? (item.keterangan || '') : '';

    updateModalBarcodePreview();
    openModal('modal-barang');
    document.getElementById('barang-nama').focus();
  }

  function renderBarcodeLabelCopies(item) {
    const container = document.getElementById('barcode-labels');
    const summary = document.getElementById('label-print-summary');
    const printButton = document.getElementById('btn-print-barcode');
    if (!container) return;

    const quantity = Math.max(0, Number.parseInt(item.stok, 10) || 0);
    container.replaceChildren();
    if (summary) {
      summary.textContent = quantity > 0
        ? `Siap mencetak ${quantity} label sesuai stok barang.`
        : 'Stok barang 0, tidak ada label yang dapat dicetak.';
    }
    if (printButton) {
      printButton.disabled = quantity === 0;
      printButton.title = quantity === 0 ? 'Stok barang 0' : `Cetak ${quantity} label`;
      printButton.textContent = quantity === 0 ? 'Tidak Ada Label' : `Cetak ${quantity} Label`;
    }

    if (quantity === 0) {
      const empty = document.createElement('div');
      empty.className = 'rounded-2xl border border-amber-200 bg-amber-50 p-5 text-center text-sm font-medium text-amber-800';
      empty.textContent = 'Stok barang saat ini 0.';
      container.appendChild(empty);
      return;
    }

    const fragment = document.createDocumentFragment();
    for (let unit = 1; unit <= quantity; unit += 1) {
      const label = document.createElement('div');
      label.className = 'barcode-label';
      label.innerHTML = `
        <p class="text-[10px] font-bold uppercase tracking-widest text-emerald-700">Inventaris Sekolah</p>
        <p class="mt-1 text-base font-bold text-slate-900">${escapeHtml(item.nama_barang)}</p>
        <p class="text-xs text-slate-500">${escapeHtml(item.kode_barang)} - ${escapeHtml(item.nama_kategori || 'Inventaris')}</p>
        <p class="mt-1 text-[11px] font-semibold text-slate-500">Unit ${unit}/${quantity}</p>
        <div class="mt-3 flex justify-center overflow-hidden">
          <svg data-label-barcode-svg class="max-w-full"></svg>
        </div>
        <p data-label-barcode-text class="mt-1 font-mono text-xs font-semibold tracking-wider text-slate-700"></p>
      `;
      const unitBarcode = `UNIT-${Number(item.id_barang)}-${String(unit).padStart(4, '0')}`;
      label.dataset.unitBarcode = unitBarcode;
      label.querySelector('[data-label-barcode-text]').textContent = unitBarcode;
      fragment.appendChild(label);
    }
    container.appendChild(fragment);

    container.querySelectorAll('.barcode-label').forEach((label) => {
      renderBarcodeSvg(label.querySelector('[data-label-barcode-svg]'), label.dataset.unitBarcode, { height: 70, width: 2.1, displayValue: false, margin: 6 });
    });
  }

  function openBarcodeLabelModal(item) {
    state.activeLabelItem = item;
    renderBarcodeLabelCopies(item);
    openModal('modal-barcode-label');
  }

  function downloadActiveBarcodePng() {
    const item = state.activeLabelItem;
    const svg = document.querySelector('#barcode-labels [data-label-barcode-svg]');
    if (!item || !svg) return;
    const barcodeVal = document.querySelector('#barcode-labels .barcode-label')?.dataset.unitBarcode || item.barcode || item.kode_barang;

    const svgData = new XMLSerializer().serializeToString(svg);
    const img = new Image();
    const svgBlob = new Blob([svgData], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(svgBlob);

    img.onload = () => {
      const pad = 28;
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(380, img.width * 2 + pad * 2);
      canvas.height = img.height * 2 + 110;
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      ctx.fillStyle = '#0f172a';
      ctx.font = 'bold 18px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(item.nama_barang, canvas.width / 2, 30);

      ctx.fillStyle = '#64748b';
      ctx.font = '13px sans-serif';
      ctx.fillText(item.kode_barang, canvas.width / 2, 50);

      const drawW = img.width * 2;
      const drawH = img.height * 2;
      ctx.drawImage(img, (canvas.width - drawW) / 2, 62, drawW, drawH);

      ctx.fillStyle = '#0f172a';
      ctx.font = 'bold 15px monospace';
      ctx.fillText(barcodeVal, canvas.width / 2, 62 + drawH + 22);

      URL.revokeObjectURL(url);
      const a = document.createElement('a');
      a.download = `barcode-${item.kode_barang}.png`;
      a.href = canvas.toDataURL('image/png');
      a.click();
    };
    img.src = url;
  }

  async function openDetailBarangModal(idOrItem) {
    try {
      const item = typeof idOrItem === 'object' && idOrItem ? idOrItem : (await api(`/barang/${idOrItem}`)).data;
      const barcodeVal = item.barcode || item.kode_barang;
      document.getElementById('detail-barang-nama').textContent = item.nama_barang;
      document.getElementById('detail-barang-kode').textContent = item.kode_barang;
      document.getElementById('detail-barang-barcode').textContent = barcodeVal;
      document.getElementById('detail-barang-kategori').textContent = item.nama_kategori || '-';
      document.getElementById('detail-barang-stok').textContent = `${Number(item.stok)} unit`;
      document.getElementById('detail-barang-kondisi').innerHTML = badgeKondisi(item.kondisi);
      document.getElementById('detail-barang-ket').textContent = item.keterangan || 'Tidak ada keterangan tambahan.';
      renderBarcodeSvg(document.getElementById('detail-barang-svg'), barcodeVal, { height: 56, width: 1.9, displayValue: false, margin: 4 });
      document.getElementById('detail-barang-btn-label').onclick = () => {
        closeModal('modal-detail-barang');
        openBarcodeLabelModal(item);
      };
      document.getElementById('detail-barang-btn-edit').onclick = () => {
        closeModal('modal-detail-barang');
        openBarangModal(item);
      };
      openModal('modal-detail-barang');
    } catch (e) { showToast(e.message, 'error'); }
  }

  async function lookupBarcode(code, sourceInput = null) {
    const trimmed = code.trim();
    if (!trimmed) return;
    try {
      const res = await api(`/barcode/${encodeURIComponent(trimmed)}`);
      if (res.data) {
        showToast(`Barcode ditemukan: ${res.data.nama_barang} (${res.data.kode_barang})`);
        openDetailBarangModal(res.data);
      }
    } catch (e) {
      showToast(`Barcode "${trimmed}" tidak ditemukan.`, 'error');
    } finally {
      if (sourceInput) {
        sourceInput.value = '';
        if (document.getElementById('scanner-autofocus')?.checked) {
          sourceInput.focus();
        }
      }
    }
  }

  // Peminjaman & Persetujuan
  function confirmApproveLoan(loan) {
    confirmAction(
      'Konfirmasi Persetujuan',
      `Setujui pengajuan #${loan.id_peminjaman} oleh "${loan.nama_peminjam}" untuk "${loan.nama_barang}" (${Number(loan.jumlah)} unit)? Stok barang akan dikurangi otomatis oleh sistem.`,
      async () => {
        try {
          await api(`/peminjaman/${loan.id_peminjaman}/setujui`, { method: 'POST' });
          showToast('Peminjaman berhasil disetujui');
          closeModal('modal-detail-peminjaman');
          loadPeminjaman();
          loadStats();
        } catch (e) { showToast(e.message, 'error'); }
      },
      { okText: 'Ya, Setujui', okClass: 'rounded-xl bg-emerald-700 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-800' }
    );
  }

  function updateReturnFinePreview() {
    const loan = state.activeReturnLoan;
    const box = document.getElementById('kembali-fine-box');
    const tglKembali = document.getElementById('kembali-tgl')?.value || '';
    if (!loan || !box) return;
    if (tglKembali && loan.tgl_pinjam && tglKembali < loan.tgl_pinjam) {
      box.className = 'rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-semibold text-red-700';
      box.textContent = `Tanggal pengembalian tidak boleh lebih awal dari tanggal pinjam (${loan.tgl_pinjam}).`;
      return;
    }
    const { lateDays, fine } = UI.estimateReturnFine(loan.tgl_kembali_rencana, tglKembali, loan.jumlah);
    if (lateDays > 0) {
      box.className = 'rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-900';
      box.innerHTML = `<div class="font-bold">Terlambat ${lateDays} hari — Estimasi Denda: ${formatRupiah(fine)}</div><div class="mt-0.5 text-[11px] text-amber-800">Tarif Rp2.000 / hari / unit (perhitungan final diproses oleh database).</div>`;
    } else {
      box.className = 'rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs text-emerald-800';
      box.innerHTML = '<div class="font-bold">Tepat Waktu — Estimasi Denda: Rp0</div><div class="mt-0.5 text-[11px] text-emerald-700">Stok barang akan otomatis dikembalikan saat dikonfirmasi.</div>';
    }
  }

  function openPengembalianModal(loan) {
    state.activeReturnLoan = loan;
    document.getElementById('kembali-id').value = loan.id_peminjaman;
    document.getElementById('kembali-info').textContent = `Transaksi #${loan.id_peminjaman} • ${loan.nama_peminjam}`;
    document.getElementById('kembali-detail-box').innerHTML = `
      <div><span class="text-slate-400">Barang:</span> <strong class="text-slate-800">${escapeHtml(loan.nama_barang)}</strong></div>
      <div><span class="text-slate-400">Jumlah:</span> <strong class="text-slate-800">${Number(loan.jumlah)} unit</strong></div>
      <div><span class="text-slate-400">Tgl Pinjam:</span> <strong class="text-slate-800">${escapeHtml(loan.tgl_pinjam)}</strong></div>
      <div><span class="text-slate-400">Jatuh Tempo:</span> <strong class="text-slate-800">${escapeHtml(loan.tgl_kembali_rencana)}</strong></div>
    `;
    document.getElementById('kembali-tgl').value = todayIso();
    document.getElementById('kembali-kondisi').value = 'baik';
    document.getElementById('kembali-catatan').value = '';
    updateReturnFinePreview();
    openModal('modal-pengembalian');
  }

  async function openDetailPeminjamanModal(id) {
    try {
      const res = await api(`/peminjaman/${id}`);
      const p = res.data;
      document.getElementById('dp-title').textContent = `Peminjaman #${p.id_peminjaman}`;
      document.getElementById('dp-peminjam').textContent = p.nama_peminjam;
      document.getElementById('dp-status').innerHTML = badgeStatusPinjam(p.status);
      document.getElementById('dp-barang').textContent = p.nama_barang;
      document.getElementById('dp-jumlah').textContent = `${Number(p.jumlah)} unit`;
      document.getElementById('dp-tgl-pinjam').textContent = p.tgl_pinjam;
      document.getElementById('dp-tgl-rencana').textContent = p.tgl_kembali_rencana;
      document.getElementById('dp-catatan').textContent = `Petugas: ${p.nama_petugas || '-'} • Catatan: ${p.catatan || '-'}`;

      const retBox = document.getElementById('dp-return-box');
      if (p.tgl_kembali) {
        retBox.classList.remove('hidden');
        document.getElementById('dp-return-info').textContent =
          `Dikembalikan: ${p.tgl_kembali} • Kondisi: ${p.kondisi_kembali || '-'} • Terlambat: ${Number(p.hari_terlambat || 0)} hari • Denda: ${formatRupiah(p.denda || 0)}`;
      } else {
        retBox.classList.add('hidden');
      }

      const actionsEl = document.getElementById('dp-actions');
      const btns = [];
      if (p.status === 'menunggu') {
        btns.push('<button type="button" id="dp-btn-approve" class="rounded-xl bg-emerald-700 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-800">Setujui</button>');
        btns.push('<button type="button" id="dp-btn-reject" class="rounded-xl border border-red-200 px-3.5 py-2 text-xs font-semibold text-red-600 hover:bg-red-50">Tolak</button>');
      } else if (p.status === 'disetujui') {
        btns.push('<button type="button" id="dp-btn-return" class="rounded-xl bg-emerald-700 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-800">Proses Pengembalian</button>');
      }
      btns.push('<button type="button" data-close-modal="modal-detail-peminjaman" class="rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50">Tutup</button>');
      actionsEl.innerHTML = btns.join('');

      actionsEl.querySelector('[data-close-modal]')?.addEventListener('click', () => closeModal('modal-detail-peminjaman'));
      document.getElementById('dp-btn-approve')?.addEventListener('click', () => confirmApproveLoan(p));
      document.getElementById('dp-btn-reject')?.addEventListener('click', () => {
        closeModal('modal-detail-peminjaman');
        document.getElementById('tolak-id').value = p.id_peminjaman;
        document.getElementById('tolak-catatan').value = '';
        openModal('modal-tolak');
      });
      document.getElementById('dp-btn-return')?.addEventListener('click', () => {
        closeModal('modal-detail-peminjaman');
        openPengembalianModal(p);
      });

      openModal('modal-detail-peminjaman');
    } catch (e) { showToast(e.message, 'error'); }
  }

  async function loadPeminjaman() {
    const q = document.getElementById('peminjaman-search').value.trim();
    const status = document.getElementById('peminjaman-status').value;
    const params = new URLSearchParams({ page: String(state.peminjamanPage) });
    if (q) params.set('q', q);
    if (status) params.set('status', status);

    const tbody = document.getElementById('peminjaman-tbody');
    if (tbody) tbody.innerHTML = UI.renderSkeletonRows(7, 5);
    try {
      const res = await api(`/peminjaman?${params.toString()}`);
      const items = res.data?.items || [];
      state.peminjamanCache.clear();
      items.forEach((p) => state.peminjamanCache.set(Number(p.id_peminjaman), p));

      if (!items.length) {
        tbody.innerHTML = UI.renderEmptyState(7, 'Tidak ada data peminjaman', 'Coba ubah filter status atau kata kunci pencarian.');
        renderPagination('peminjaman-pagination', res.data?.pagination, (p) => { state.peminjamanPage = p; loadPeminjaman(); });
        return;
      }

      tbody.innerHTML = items.map((p) => {
        let actions = `<button type="button" data-detail-pinjam="${p.id_peminjaman}" class="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50">Detail</button>
                       <button type="button" data-nota-pinjam="${p.id_peminjaman}" class="rounded-lg border border-emerald-200 bg-emerald-50/70 px-2.5 py-1.5 text-xs font-semibold text-emerald-800 hover:bg-emerald-100">Nota</button>`;
        if (p.status === 'menunggu') {
          actions += `
            <button type="button" data-approve-pinjam="${p.id_peminjaman}" class="rounded-lg bg-emerald-700 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-800">Setujui</button>
            <button type="button" data-reject-pinjam="${p.id_peminjaman}" class="rounded-lg border border-red-200 px-2.5 py-1.5 text-xs font-semibold text-red-600 hover:bg-red-50">Tolak</button>
          `;
        } else if (p.status === 'disetujui') {
          actions += `<button type="button" data-return-pinjam="${p.id_peminjaman}" class="rounded-lg border border-emerald-300 bg-emerald-50 px-2.5 py-1.5 text-xs font-semibold text-emerald-800 hover:bg-emerald-100">Proses Kembali</button>`;
        }

        return `
          <tr class="hover:bg-slate-50/70">
            <td class="px-5 py-3.5 font-mono text-xs font-semibold text-slate-500">#${p.id_peminjaman}</td>
            <td class="px-4 py-3.5 font-semibold text-slate-900">${escapeHtml(p.nama_peminjam)}</td>
            <td class="px-4 py-3.5 text-slate-700">${escapeHtml(p.nama_barang)}</td>
            <td class="px-4 py-3.5 font-semibold">${Number(p.jumlah)}</td>
            <td class="px-4 py-3.5 text-xs text-slate-500">
              <div>Pinjam: ${escapeHtml(p.tgl_pinjam)}</div>
              <div>Rencana: ${escapeHtml(p.tgl_kembali_rencana)}</div>
            </td>
            <td class="px-4 py-3.5">${badgeStatusPinjam(p.status)}</td>
            <td class="px-5 py-3.5 text-right whitespace-nowrap space-x-1">${actions}</td>
          </tr>
        `;
      }).join('');

      tbody.querySelectorAll('[data-detail-pinjam]').forEach((b) => {
        b.addEventListener('click', () => openDetailPeminjamanModal(Number(b.dataset.detailPinjam)));
      });
      tbody.querySelectorAll('[data-nota-pinjam]').forEach((b) => {
        b.addEventListener('click', () => UI.openNotaPeminjaman(Number(b.dataset.notaPinjam)));
      });
      tbody.querySelectorAll('[data-approve-pinjam]').forEach((b) => {
        b.addEventListener('click', () => {
          const loan = state.peminjamanCache.get(Number(b.dataset.approvePinjam));
          if (loan) confirmApproveLoan(loan);
        });
      });
      tbody.querySelectorAll('[data-reject-pinjam]').forEach((b) => {
        b.addEventListener('click', () => {
          document.getElementById('tolak-id').value = b.dataset.rejectPinjam;
          document.getElementById('tolak-catatan').value = '';
          openModal('modal-tolak');
        });
      });
      tbody.querySelectorAll('[data-return-pinjam]').forEach((b) => {
        b.addEventListener('click', () => {
          const loan = state.peminjamanCache.get(Number(b.dataset.returnPinjam));
          if (loan) openPengembalianModal(loan);
        });
      });

      renderPagination('peminjaman-pagination', res.data?.pagination, (p) => { state.peminjamanPage = p; loadPeminjaman(); });
    } catch (e) {
      tbody.innerHTML = `<tr><td colspan="7" class="px-5 py-8 text-center text-red-600">${escapeHtml(e.message)}</td></tr>`;
    }
  }

  // Pengembalian (Daftar Belum Dikembalikan + Riwayat)
  async function loadPengembalian() {
    const pendingTbody = document.getElementById('pengembalian-pending-tbody');
    const tbody = document.getElementById('pengembalian-tbody');
    if (pendingTbody) pendingTbody.innerHTML = UI.renderSkeletonRows(6, 3);
    if (tbody) tbody.innerHTML = UI.renderSkeletonRows(7, 4);

    try {
      const [pendingRes, historyRes] = await Promise.all([
        api('/peminjaman?status=disetujui&page=1'),
        api(`/pengembalian?page=${state.pengembalianPage}`),
      ]);

      const activeLoans = pendingRes.data?.items || [];
      if (pendingTbody) {
        if (!activeLoans.length) {
          pendingTbody.innerHTML = UI.renderEmptyState(6, 'Semua barang sudah dikembalikan', 'Tidak ada peminjaman aktif yang menunggu pengembalian.');
        } else {
          pendingTbody.innerHTML = activeLoans.map((p) => {
            state.peminjamanCache.set(Number(p.id_peminjaman), p);
            const { lateDays, fine } = UI.estimateReturnFine(p.tgl_kembali_rencana, todayIso(), p.jumlah);
            const timeBadge = lateDays > 0
              ? `<span class="ds-badge ds-badge-danger">Terlambat ${lateDays} hr (${formatRupiah(fine)})</span>`
              : '<span class="ds-badge ds-badge-info">Dalam Jadwal</span>';
            return `
              <tr class="hover:bg-slate-50/70">
                <td class="px-5 py-3 font-mono text-xs text-slate-500">#${p.id_peminjaman}</td>
                <td class="px-4 py-3 font-semibold text-slate-900">${escapeHtml(p.nama_peminjam)}</td>
                <td class="px-4 py-3 text-slate-700">${escapeHtml(p.nama_barang)} <span class="text-xs text-slate-400">(${Number(p.jumlah)} unit)</span></td>
                <td class="px-4 py-3 text-xs font-semibold text-slate-600">${escapeHtml(p.tgl_kembali_rencana)}</td>
                <td class="px-4 py-3">${timeBadge}</td>
                <td class="px-5 py-3 text-right">
                  <button type="button" data-proc-return="${p.id_peminjaman}" class="rounded-lg bg-emerald-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-800">Proses Kembali</button>
                </td>
              </tr>
            `;
          }).join('');
          pendingTbody.querySelectorAll('[data-proc-return]').forEach((b) => {
            b.addEventListener('click', () => {
              const loan = state.peminjamanCache.get(Number(b.dataset.procReturn));
              if (loan) openPengembalianModal(loan);
            });
          });
        }
      }

      const items = historyRes.data?.items || [];
      if (!items.length) {
        tbody.innerHTML = UI.renderEmptyState(7, 'Belum ada riwayat pengembalian', 'Riwayat pengembalian akan muncul di sini setelah transaksi diproses.');
      } else {
        tbody.innerHTML = items.map((r) => `
          <tr class="hover:bg-slate-50/70">
            <td class="px-5 py-3.5 font-mono text-xs text-slate-500">#${r.id_pengembalian}</td>
            <td class="px-4 py-3.5 font-semibold text-slate-900">${escapeHtml(r.nama_peminjam)}</td>
            <td class="px-4 py-3.5 text-slate-700">${escapeHtml(r.nama_barang)} (${Number(r.jumlah)})</td>
            <td class="px-4 py-3.5 text-xs text-slate-600">${escapeHtml(r.tgl_kembali)}</td>
            <td class="px-4 py-3.5">${badgeKondisi(r.kondisi_kembali)}</td>
            <td class="px-4 py-3.5 text-xs">
              <span class="font-semibold ${Number(r.denda) > 0 ? 'text-red-600' : 'text-slate-600'}">${formatRupiah(r.denda)}</span>
              <span class="text-slate-400">(${Number(r.hari_terlambat || 0)} hari)</span>
            </td>
            <td class="px-5 py-3.5 text-xs text-slate-600">${escapeHtml(r.nama_petugas)}</td>
          </tr>
        `).join('');
      }
      renderPagination('pengembalian-pagination', historyRes.data?.pagination, (p) => { state.pengembalianPage = p; loadPengembalian(); });
    } catch (e) {
      if (tbody) tbody.innerHTML = `<tr><td colspan="7" class="px-5 py-8 text-center text-red-600">${escapeHtml(e.message)}</td></tr>`;
    }
  }

  // Users
  async function loadUsers() {
    const tbody = document.getElementById('users-tbody');
    if (tbody) tbody.innerHTML = UI.renderSkeletonRows(6, 4);
    const params = new URLSearchParams({ page: String(state.usersPage) });
    const search = document.getElementById('users-search')?.value.trim() || '';
    const role = document.getElementById('users-filter-role')?.value || '';
    const status = document.getElementById('users-filter-status')?.value || '';
    if (search) params.set('search', search);
    if (role) params.set('role', role);
    if (status) params.set('status', status);

    try {
      const res = await api(`/users?${params.toString()}`);
      const items = res.data?.items || [];
      state.userCache.clear();
      items.forEach((u) => state.userCache.set(Number(u.id_user), u));

      if (!items.length) {
        tbody.innerHTML = UI.renderEmptyState(6, 'Tidak ada pengguna ditemukan', 'Ubah filter pencarian atau klik Reset Filter.');
        renderPagination('users-pagination', res.data?.pagination, (p) => { state.usersPage = p; loadUsers(); });
        return;
      }

      tbody.innerHTML = items.map((u) => {
        const actions = [
          { label: 'Lihat Detail', attr: `data-detail-user="${u.id_user}"` },
          { label: 'Edit Pengguna', attr: `data-edit-user="${u.id_user}"` },
        ];
        if (Number(u.id_user) !== Number(currentUser.id_user)) {
          actions.push({ label: 'Hapus Pengguna', attr: `data-del-user="${u.id_user}"`, danger: true });
        }
        return `
          <tr class="hover:bg-slate-50/70">
            <td class="px-5 py-3.5">
              <button type="button" data-detail-user="${u.id_user}" class="text-left font-semibold text-slate-900 hover:text-emerald-700">${escapeHtml(u.nama_lengkap)}</button>
            </td>
            <td class="px-4 py-3.5 font-mono text-xs text-slate-600">${escapeHtml(u.username)}</td>
            <td class="px-4 py-3.5"><span class="ds-badge ds-badge-neutral capitalize">${escapeHtml(u.role)}</span></td>
            <td class="px-4 py-3.5 text-xs text-slate-600">${escapeHtml(u.no_telp || '-')}</td>
            <td class="px-4 py-3.5">
              <span class="ds-badge capitalize ${u.status === 'aktif' ? 'ds-badge-success' : 'ds-badge-danger'}">${escapeHtml(u.status)}</span>
            </td>
            <td class="px-5 py-3.5 text-right">${renderActionMenu(actions)}</td>
          </tr>
        `;
      }).join('');

      tbody.querySelectorAll('[data-detail-user]').forEach((b) => {
        b.addEventListener('click', () => { closeAllActionMenus(); openDetailUserModal(Number(b.dataset.detailUser)); });
      });
      tbody.querySelectorAll('[data-edit-user]').forEach((b) => {
        b.addEventListener('click', () => { closeAllActionMenus(); openUserModal(state.userCache.get(Number(b.dataset.editUser))); });
      });
      tbody.querySelectorAll('[data-del-user]').forEach((b) => {
        b.addEventListener('click', () => {
          closeAllActionMenus();
          const usr = state.userCache.get(Number(b.dataset.delUser));
          confirmAction('Hapus Pengguna', `Yakin ingin menghapus akun "${usr?.username}"?`, async () => {
            try {
              await api(`/users/${usr.id_user}`, { method: 'DELETE' });
              showToast('Pengguna berhasil dihapus');
              loadUsers();
              loadStats();
            } catch (e) { showToast(e.message, 'error'); }
          });
        });
      });
      renderPagination('users-pagination', res.data?.pagination, (p) => { state.usersPage = p; loadUsers(); });
    } catch (e) {
      tbody.innerHTML = `<tr><td colspan="6" class="px-5 py-8 text-center text-red-600">${escapeHtml(e.message)}</td></tr>`;
    }
  }

  async function openDetailUserModal(id) {
    try {
      const res = await api(`/users/${id}`);
      const u = res.data;
      document.getElementById('detail-usr-nama').textContent = u.nama_lengkap;
      document.getElementById('detail-usr-username').textContent = `@${u.username}`;
      document.getElementById('detail-usr-telp').textContent = u.no_telp || '-';
      document.getElementById('detail-usr-role').innerHTML = `<span class="ds-badge ds-badge-primary capitalize">${escapeHtml(u.role)}</span>`;
      document.getElementById('detail-usr-status').innerHTML = `<span class="ds-badge capitalize ${u.status === 'aktif' ? 'ds-badge-success' : 'ds-badge-danger'}">${escapeHtml(u.status)}</span>`;
      document.getElementById('detail-usr-created').textContent = u.created_at || '-';
      document.getElementById('detail-usr-btn-edit').onclick = () => {
        closeModal('modal-detail-user');
        openUserModal(u);
      };
      openModal('modal-detail-user');
    } catch (e) { showToast(e.message, 'error'); }
  }

  function openUserModal(user = null) {
    document.getElementById('modal-user-title').textContent = user ? 'Edit Pengguna' : 'Tambah Pengguna';
    document.getElementById('user-id').value = user ? user.id_user : '';
    document.getElementById('user-nama').value = user ? user.nama_lengkap : '';
    document.getElementById('user-username').value = user ? user.username : '';
    document.getElementById('user-telp').value = user ? (user.no_telp || '') : '';
    document.getElementById('user-role').value = user ? user.role : 'peminjam';
    document.getElementById('user-status').value = user ? user.status : 'aktif';
    const passInput = document.getElementById('user-password');
    passInput.value = '';
    passInput.required = !user;
    document.getElementById('user-pass-hint').textContent = user ? '(kosongkan jika tidak diubah)' : '(wajib, min. 8 karakter)';
    openModal('modal-user');
  }

  // Laporan
  const REPORT_TITLES = {
    peminjaman: 'Laporan Peminjaman Barang',
    pengembalian: 'Laporan Pengembalian Barang',
    inventaris: 'Laporan Inventaris Barang',
    terlambat: 'Laporan Keterlambatan Pengembalian',
    denda: 'Laporan Denda Keterlambatan',
    aktivitas: 'Laporan Log Aktivitas Sistem',
  };
  let reportPage = 1;
  let lastReportRows = [];

  async function loadLaporan(type) {
    state.reportType = type;
    document.querySelectorAll('[data-report-tab]').forEach((btn) => {
      const active = btn.dataset.reportTab === type;
      btn.className = `report-tab-btn rounded-xl px-3.5 py-2 text-xs font-semibold ${
        active ? 'bg-emerald-700 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
      }`;
    });

    const statusSel = document.getElementById('report-status');
    const peminjamSel = document.getElementById('report-peminjam');
    const startEl = document.getElementById('report-start');
    const endEl = document.getElementById('report-end');
    if (statusSel) statusSel.disabled = type !== 'peminjaman';
    if (peminjamSel) peminjamSel.disabled = !['peminjaman', 'pengembalian', 'terlambat', 'denda'].includes(type);
    if (startEl) startEl.disabled = type === 'inventaris';
    if (endEl) endEl.disabled = type === 'inventaris';

    const container = document.getElementById('laporan-container');
    const summaryEl = document.getElementById('laporan-summary');
    container.innerHTML = `<table class="w-full"><tbody>${UI.renderSkeletonRows(6, 5)}</tbody></table>`;

    const params = new URLSearchParams({ page: String(reportPage) });
    const q = document.getElementById('report-search')?.value.trim() || '';
    const start = startEl?.value || '';
    const end = endEl?.value || '';
    const status = statusSel?.value || '';
    const peminjam = peminjamSel?.value || '';
    if (q) params.set('q', q);
    if (start && type !== 'inventaris') params.set('start_date', start);
    if (end && type !== 'inventaris') params.set('end_date', end);
    if (status && type === 'peminjaman') params.set('status', status);
    if (peminjam && ['peminjaman', 'pengembalian', 'terlambat', 'denda'].includes(type)) params.set('peminjam', peminjam);

    // Perbarui header cetak agar konsisten dengan filter aktif
    const titleEl = document.getElementById('print-report-title');
    const periodEl = document.getElementById('print-report-period');
    const dateEl = document.getElementById('print-report-date');
    if (titleEl) titleEl.textContent = REPORT_TITLES[type] || 'Laporan Sistem';
    if (periodEl) {
      const periodTxt = start || end ? `${start || 'Awal'} s/d ${end || 'Sekarang'}` : 'Semua Periode';
      const extra = [peminjam ? `Peminjam: ${peminjam}` : '', status && type === 'peminjaman' ? `Status: ${status}` : ''].filter(Boolean).join(' • ');
      periodEl.textContent = `Periode: ${periodTxt}${extra ? ' • ' + extra : ''}`;
    }
    if (dateEl) dateEl.textContent = `Tanggal cetak: ${new Date().toLocaleString('id-ID')}`;

    try {
      const res = await api(`/laporan/${type}?${params.toString()}`);
      const rows = res.data?.items || [];
      lastReportRows = rows;
      state.lastReportSummary = res.data?.summary || null;

      if (peminjamSel && Array.isArray(res.data?.peminjam_options)) {
        const prev = peminjamSel.value;
        peminjamSel.innerHTML = '<option value="">Semua Peminjam</option>' +
          res.data.peminjam_options.map((n) => `<option value="${escapeHtml(n)}">${escapeHtml(n)}</option>`).join('');
        peminjamSel.value = prev;
      }

      if (summaryEl) {
        summaryEl.innerHTML = UI.renderReportSummary(res.data?.summary);
      }

      container.innerHTML = UI.renderReportTable(rows);
      renderPagination('laporan-pagination', res.data?.pagination, (pg) => { reportPage = pg; loadLaporan(state.reportType); });
    } catch (e) {
      lastReportRows = [];
      container.innerHTML = `<p class="p-6 text-center text-sm text-red-600">${escapeHtml(e.message)}</p>`;
    }
  }

  // Bind all form & button events
  function bindEvents() {
    document.getElementById('topbar-add-barang')?.addEventListener('click', () => openBarangModal());
    document.getElementById('btn-refresh-barang')?.addEventListener('click', () => loadBarang());
    document.getElementById('btn-add-kategori')?.addEventListener('click', () => openKategoriModal());
    document.getElementById('btn-refresh-peminjaman')?.addEventListener('click', () => loadPeminjaman());
    document.getElementById('btn-refresh-pengembalian')?.addEventListener('click', () => loadPengembalian());
    document.getElementById('btn-add-user')?.addEventListener('click', () => openUserModal());

    // Debounced search & filters
    let searchTimer = null;
    document.getElementById('barang-search')?.addEventListener('input', () => {
      clearTimeout(searchTimer);
      searchTimer = setTimeout(() => { state.barangPage = 1; loadBarang(); }, 250);
    });
    document.getElementById('barang-filter-kategori')?.addEventListener('change', () => { state.barangPage = 1; loadBarang(); });
    document.getElementById('barang-filter-kondisi')?.addEventListener('change', () => { state.barangPage = 1; loadBarang(); });

    let pSearchTimer = null;
    document.getElementById('peminjaman-search')?.addEventListener('input', () => {
      clearTimeout(pSearchTimer);
      pSearchTimer = setTimeout(() => { state.peminjamanPage = 1; loadPeminjaman(); }, 250);
    });
    document.getElementById('peminjaman-status')?.addEventListener('change', () => { state.peminjamanPage = 1; loadPeminjaman(); });

    // Quick Barcode Scanner (Topbar & USB Scanner Bar)
    document.getElementById('quick-scan-form')?.addEventListener('submit', (e) => {
      e.preventDefault();
      const inp = document.getElementById('quick-scan-input');
      lookupBarcode(inp.value, inp);
    });
    document.getElementById('barang-scanner-form')?.addEventListener('submit', (e) => {
      e.preventDefault();
      const inp = document.getElementById('barang-scanner-input');
      lookupBarcode(inp.value, inp);
    });
    const autoFocusChk = document.getElementById('scanner-autofocus');
    if (autoFocusChk) {
      autoFocusChk.checked = localStorage.getItem('scanner_autofocus') === '1';
      autoFocusChk.addEventListener('change', () => {
        localStorage.setItem('scanner_autofocus', autoFocusChk.checked ? '1' : '0');
        if (autoFocusChk.checked) document.getElementById('barang-scanner-input')?.focus();
      });
    }

    // Reset filter Master Data
    document.getElementById('btn-reset-barang')?.addEventListener('click', () => {
      document.getElementById('barang-search').value = '';
      document.getElementById('barang-filter-kategori').value = '';
      document.getElementById('barang-filter-kondisi').value = '';
      state.barangPage = 1;
      loadBarang();
    });

    let kTimer = null;
    document.getElementById('kategori-search')?.addEventListener('input', () => {
      clearTimeout(kTimer);
      kTimer = setTimeout(() => loadKategori(), 250);
    });
    document.getElementById('btn-reset-kategori')?.addEventListener('click', () => {
      document.getElementById('kategori-search').value = '';
      loadKategori();
    });

    document.getElementById('btn-reset-users')?.addEventListener('click', () => {
      document.getElementById('users-search').value = '';
      document.getElementById('users-filter-role').value = '';
      document.getElementById('users-filter-status').value = '';
      state.usersPage = 1;
      loadUsers();
    });

    // Live barcode preview di modal barang
    document.getElementById('barang-kode')?.addEventListener('input', updateModalBarcodePreview);
    document.getElementById('barang-barcode')?.addEventListener('input', updateModalBarcodePreview);
    document.getElementById('btn-gen-barcode')?.addEventListener('click', () => {
      document.getElementById('barang-barcode').value = generateUniqueBarcode();
      updateModalBarcodePreview();
    });
    document.getElementById('btn-sync-kode')?.addEventListener('click', () => {
      const kode = document.getElementById('barang-kode').value.trim();
      document.getElementById('barang-barcode').value = kode;
      updateModalBarcodePreview();
    });

    // Barcode label modal actions
    document.getElementById('btn-print-barcode')?.addEventListener('click', () => window.print());
    document.getElementById('btn-download-barcode')?.addEventListener('click', downloadActiveBarcodePng);
    document.getElementById('btn-copy-barcode')?.addEventListener('click', async () => {
      const text = document.querySelector('#barcode-labels [data-label-barcode-text]')?.textContent.trim() || '';
      if (!text) return;
      try {
        await navigator.clipboard.writeText(text);
        showToast(`Kode "${text}" disalin`);
      } catch {
        showToast('Gagal menyalin ke clipboard', 'error');
      }
    });

    // Submit Barang
    document.getElementById('form-barang')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const errEl = document.getElementById('form-barang-error');
      const saveBtn = document.getElementById('btn-save-barang');
      errEl.classList.add('hidden');
      saveBtn.disabled = true;

      const id = document.getElementById('barang-id').value;
      const kode = document.getElementById('barang-kode').value.trim();
      const barcodeInput = document.getElementById('barang-barcode').value.trim();
      const payload = {
        id_kategori: Number(document.getElementById('barang-kategori').value),
        kode_barang: kode,
        barcode: barcodeInput || kode,
        nama_barang: document.getElementById('barang-nama').value.trim(),
        stok: Number(document.getElementById('barang-stok').value),
        kondisi: document.getElementById('barang-kondisi').value,
        keterangan: document.getElementById('barang-keterangan').value.trim() || null,
      };

      try {
        if (id) {
          await api(`/barang/${id}`, { method: 'PUT', body: payload });
          showToast('Data barang berhasil diperbarui');
        } else {
          await api('/barang', { method: 'POST', body: payload });
          showToast('Barang baru & barcode berhasil ditambahkan');
        }
        closeModal('modal-barang');
        await loadBarang();
        loadStats();
      } catch (err) {
        const detail = err.errors ? Object.values(err.errors).flat().join(' ') : '';
        errEl.textContent = detail ? `${err.message} ${detail}` : err.message;
        errEl.classList.remove('hidden');
      } finally {
        saveBtn.disabled = false;
      }
    });

    // Submit Kategori
    document.getElementById('form-kategori')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const id = document.getElementById('kategori-id').value;
      const payload = {
        nama_kategori: document.getElementById('kategori-nama').value.trim(),
        deskripsi: document.getElementById('kategori-deskripsi').value.trim() || null,
      };
      try {
        if (id) {
          await api(`/kategori/${id}`, { method: 'PUT', body: payload });
          showToast('Kategori berhasil diperbarui');
        } else {
          await api('/kategori', { method: 'POST', body: payload });
          showToast('Kategori berhasil ditambahkan');
        }
        closeModal('modal-kategori');
        loadKategori();
      } catch (err) { showToast(err.message, 'error'); }
    });

    // Reset filter peminjaman & live estimasi denda pengembalian
    document.getElementById('btn-reset-peminjaman')?.addEventListener('click', () => {
      document.getElementById('peminjaman-search').value = '';
      document.getElementById('peminjaman-status').value = '';
      state.peminjamanPage = 1;
      loadPeminjaman();
    });
    document.getElementById('kembali-tgl')?.addEventListener('input', updateReturnFinePreview);

    // Submit Tolak Peminjaman (dengan guard anti double-submit)
    document.getElementById('form-tolak')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const btn = document.getElementById('btn-save-tolak');
      if (btn?.disabled) return;
      if (btn) btn.disabled = true;
      const id = document.getElementById('tolak-id').value;
      const catatan = document.getElementById('tolak-catatan').value.trim();
      try {
        await api(`/peminjaman/${id}/tolak`, { method: 'POST', body: { catatan: catatan || null } });
        closeModal('modal-tolak');
        showToast('Peminjaman ditolak');
        loadPeminjaman();
        loadStats();
      } catch (err) { showToast(err.message, 'error'); }
      finally { if (btn) btn.disabled = false; }
    });

    // Submit Pengembalian (dengan guard anti double-submit)
    document.getElementById('form-pengembalian')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const btn = document.getElementById('btn-save-kembali');
      if (btn?.disabled) return;
      if (btn) btn.disabled = true;
      const payload = {
        id_peminjaman: Number(document.getElementById('kembali-id').value),
        tgl_kembali: document.getElementById('kembali-tgl').value,
        kondisi_kembali: document.getElementById('kembali-kondisi').value,
        catatan: document.getElementById('kembali-catatan').value.trim() || null,
      };
      try {
        const res = await api('/pengembalian', { method: 'POST', body: payload });
        closeModal('modal-pengembalian');
        const denda = Number(res.data?.denda || 0) > 0 ? ` (Denda: ${formatRupiah(res.data.denda)})` : '';
        showToast(`Pengembalian berhasil diproses${denda}`);
        loadPeminjaman();
        if (state.section === 'pengembalian') loadPengembalian();
        loadStats();
      } catch (err) { showToast(err.message, 'error'); }
      finally { if (btn) btn.disabled = false; }
    });

    // Submit User
    document.getElementById('form-user')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const id = document.getElementById('user-id').value;
      const password = document.getElementById('user-password').value;
      const payload = {
        nama_lengkap: document.getElementById('user-nama').value.trim(),
        username: document.getElementById('user-username').value.trim(),
        no_telp: document.getElementById('user-telp').value.trim() || null,
        role: document.getElementById('user-role').value,
        status: document.getElementById('user-status').value,
      };
      if (password) payload.password = password;
      try {
        if (id) {
          await api(`/users/${id}`, { method: 'PUT', body: payload });
          showToast('Pengguna berhasil diperbarui');
        } else {
          await api('/users', { method: 'POST', body: payload });
          showToast('Pengguna berhasil dibuat');
        }
        closeModal('modal-user');
        loadUsers();
        loadStats();
      } catch (err) { showToast(err.message, 'error'); }
    });

    // Report tabs & filters
    document.querySelectorAll('[data-report-tab]').forEach((btn) => {
      btn.addEventListener('click', () => { reportPage = 1; loadLaporan(btn.dataset.reportTab); });
    });
    let rTimer = null;
    document.getElementById('report-search')?.addEventListener('input', () => {
      clearTimeout(rTimer);
      rTimer = setTimeout(() => { reportPage = 1; loadLaporan(state.reportType); }, 250);
    });
    document.getElementById('report-start')?.addEventListener('change', () => { reportPage = 1; loadLaporan(state.reportType); });
    document.getElementById('report-end')?.addEventListener('change', () => { reportPage = 1; loadLaporan(state.reportType); });
    document.getElementById('report-status')?.addEventListener('change', () => { reportPage = 1; loadLaporan(state.reportType); });
    document.getElementById('report-peminjam')?.addEventListener('change', () => { reportPage = 1; loadLaporan(state.reportType); });
    document.getElementById('btn-reset-report')?.addEventListener('click', () => {
      document.getElementById('report-search').value = '';
      document.getElementById('report-start').value = '';
      document.getElementById('report-end').value = '';
      document.getElementById('report-status').value = '';
      document.getElementById('report-peminjam').value = '';
      reportPage = 1;
      loadLaporan(state.reportType);
    });
    document.getElementById('btn-export-report-csv')?.addEventListener('click', () => {
      UI.exportRowsCsv(lastReportRows, `laporan-${state.reportType}-${todayIso()}.csv`);
    });
    document.getElementById('btn-print-report')?.addEventListener('click', () => {
      UI.exportReportPdf({
        title: REPORT_TITLES[state.reportType] || 'Laporan Sistem',
        period: document.getElementById('print-report-period')?.textContent || 'Periode: Semua Periode',
        summary: state.lastReportSummary || null,
        rows: lastReportRows,
        filename: `laporan-${state.reportType}-${todayIso()}.pdf`,
        printedBy: currentUser?.nama_lengkap || currentUser?.username || 'Administrator',
      });
    });

    // Users search & filters
    let uTimer = null;
    document.getElementById('users-search')?.addEventListener('input', () => {
      clearTimeout(uTimer);
      uTimer = setTimeout(() => { state.usersPage = 1; loadUsers(); }, 250);
    });
    document.getElementById('users-filter-role')?.addEventListener('change', () => { state.usersPage = 1; loadUsers(); });
    document.getElementById('users-filter-status')?.addEventListener('change', () => { state.usersPage = 1; loadUsers(); });

    // Backup & Restore Database
    document.getElementById('btn-refresh-backups')?.addEventListener('click', () => loadBackups());
    document.getElementById('btn-backup-create')?.addEventListener('click', () => createBackup(false));
    document.getElementById('btn-backup-download')?.addEventListener('click', () => createBackup(true));

    const restoreInput = document.getElementById('restore-sql-file');
    const restoreLabel = document.getElementById('restore-file-label');
    const restoreBtn = document.getElementById('btn-restore-upload');
    restoreInput?.addEventListener('change', () => {
      const f = restoreInput.files?.[0];
      if (f) {
        const sizeKb = (f.size / 1024).toFixed(1);
        restoreLabel.textContent = `${f.name} (${sizeKb} KB)`;
        restoreBtn.disabled = false;
      } else {
        restoreLabel.textContent = 'Klik untuk memilih file .sql';
        restoreBtn.disabled = true;
      }
    });

    document.getElementById('form-restore-db')?.addEventListener('submit', (e) => {
      e.preventDefault();
      const file = restoreInput?.files?.[0];
      if (!file) return;
      confirmAction(
        'Konfirmasi Restore Database',
        `Database saat ini akan ditimpa menggunakan file "${file.name}". Snapshot keamanan akan dibuat otomatis sebelum restore. Lanjutkan?`,
        async () => {
          await restoreFromUpload(file);
        },
        { okText: 'Ya, Restore Database', okClass: 'rounded-xl bg-amber-600 px-4 py-2 text-sm font-semibold text-white hover:bg-amber-700' }
      );
    });
  }

  // Database Backup & Restore
  async function loadBackups() {
    const tbody = document.getElementById('backups-tbody');
    if (!tbody) return;
    try {
      const res = await api('/database/backups');
      const dbName = res.data?.database || 'db_peminjaman_barang';
      const badge = document.getElementById('db-name-badge');
      if (badge) badge.textContent = dbName;

      const items = res.data?.backups || [];
      if (!items.length) {
        tbody.innerHTML = '<tr><td colspan="4" class="px-5 py-8 text-center text-sm text-slate-400">Belum ada file backup tersimpan di server.</td></tr>';
        return;
      }

      tbody.innerHTML = items.map((b) => `
        <tr class="hover:bg-slate-50/70">
          <td class="px-5 py-3.5 font-mono text-xs font-semibold text-slate-800">${escapeHtml(b.filename)}</td>
          <td class="px-4 py-3.5 text-xs text-slate-600">${escapeHtml(b.size_label)}</td>
          <td class="px-4 py-3.5 text-xs text-slate-500">${escapeHtml(b.created_at)}</td>
          <td class="px-5 py-3.5 text-right whitespace-nowrap space-x-1">
            <button type="button" data-dl-backup="${escapeHtml(b.filename)}" class="rounded-lg border border-emerald-200 bg-emerald-50/70 px-2.5 py-1.5 text-xs font-semibold text-emerald-800 hover:bg-emerald-100">Unduh</button>
            <button type="button" data-restore-backup="${escapeHtml(b.filename)}" class="rounded-lg border border-amber-200 bg-amber-50/70 px-2.5 py-1.5 text-xs font-semibold text-amber-800 hover:bg-amber-100">Restore</button>
            <button type="button" data-del-backup="${escapeHtml(b.filename)}" class="rounded-lg border border-rose-200 px-2.5 py-1.5 text-xs font-semibold text-rose-600 hover:bg-rose-50">Hapus</button>
          </td>
        </tr>
      `).join('');

      tbody.querySelectorAll('[data-dl-backup]').forEach((btn) => {
        btn.addEventListener('click', () => downloadBackupFile(btn.dataset.dlBackup));
      });
      tbody.querySelectorAll('[data-restore-backup]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const fname = btn.dataset.restoreBackup;
          confirmAction(
            'Konfirmasi Restore Database',
            `Pulihkan database dari snapshot "${fname}"? Snapshot keamanan baru akan dibuat otomatis sebelum restore.`,
            async () => {
              await restoreFromServer(fname);
            },
            { okText: 'Ya, Restore Database', okClass: 'rounded-xl bg-amber-600 px-4 py-2 text-sm font-semibold text-white hover:bg-amber-700' }
          );
        });
      });
      tbody.querySelectorAll('[data-del-backup]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const fname = btn.dataset.delBackup;
          confirmAction('Hapus File Backup', `Yakin ingin menghapus file backup "${fname}"?`, async () => {
            try {
              await api(`/database/backups/${encodeURIComponent(fname)}`, { method: 'DELETE' });
              showToast('File backup dihapus');
              loadBackups();
            } catch (err) { showToast(err.message, 'error'); }
          });
        });
      });
    } catch (err) {
      tbody.innerHTML = `<tr><td colspan="4" class="px-5 py-8 text-center text-sm text-rose-600">${escapeHtml(err.message)}</td></tr>`;
    }
  }

  async function createBackup(downloadAfter) {
    const btnDl = document.getElementById('btn-backup-download');
    const btnCreate = document.getElementById('btn-backup-create');
    btnDl.disabled = true;
    btnCreate.disabled = true;
    try {
      const res = await api('/database/backup', { method: 'POST' });
      const filename = res.data?.filename;
      showToast(`Backup berhasil dibuat: ${filename}`);
      await loadBackups();
      if (downloadAfter && filename) {
        await downloadBackupFile(filename);
      }
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      btnDl.disabled = false;
      btnCreate.disabled = false;
    }
  }

  async function downloadBackupFile(filename) {
    try {
      const authToken = localStorage.getItem('api_token');
      const response = await fetch(`${API_BASE}/database/backups/${encodeURIComponent(filename)}`, {
        headers: authToken ? { Authorization: `Bearer ${authToken}` } : {},
      });
      if (!response.ok) {
        let msg = 'Gagal mengunduh file backup.';
        try { const err = await response.json(); if (err.message) msg = err.message; } catch {}
        throw new Error(msg);
      }
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch (err) {
      showToast(err.message, 'error');
    }
  }

  async function restoreFromUpload(file) {
    const restoreBtn = document.getElementById('btn-restore-upload');
    const restoreInput = document.getElementById('restore-sql-file');
    const restoreLabel = document.getElementById('restore-file-label');
    restoreBtn.disabled = true;
    try {
      const fd = new FormData();
      fd.append('sql_file', file);
      const authToken = localStorage.getItem('api_token');
      const response = await fetch(`${API_BASE}/database/restore`, {
        method: 'POST',
        headers: authToken ? { Authorization: `Bearer ${authToken}` } : {},
        body: fd,
      });
      const result = await response.json();
      if (!response.ok || !result.success) {
        throw new Error(result.message || 'Restore database gagal.');
      }
      showToast(`Database berhasil di-restore! Snapshot aman: ${result.data?.safety_backup || '-'}`);
      if (restoreInput) restoreInput.value = '';
      if (restoreLabel) restoreLabel.textContent = 'Klik untuk memilih file .sql';
      await loadKategori();
      loadStats();
      loadBackups();
    } catch (err) {
      showToast(err.message, 'error');
      restoreBtn.disabled = !restoreInput?.files?.length;
    }
  }

  async function restoreFromServer(filename) {
    try {
      const res = await api('/database/restore', { method: 'POST', body: { filename } });
      showToast(`Database berhasil di-restore! Snapshot aman: ${res.data?.safety_backup || '-'}`);
      await loadKategori();
      loadStats();
      loadBackups();
    } catch (err) {
      showToast(err.message, 'error');
    }
  }

  // Bootstrap halaman
  (async () => {
    initShell();
    bindEvents();
    await loadKategori();
    loadStats();
    layoutCtrl.navigate(layoutCtrl.getInitialSection(), { push: false });
  })();
})();
