(() => {
  const token = localStorage.getItem('api_token');
  let user = null;
  try {
    user = JSON.parse(localStorage.getItem('current_user') || 'null');
  } catch {
    localStorage.removeItem('api_token');
    localStorage.removeItem('current_user');
  }
  if (!token || !user || typeof user !== 'object') {
    window.location.replace('login.html');
    return;
  }
  if (user.role === 'admin') {
    window.location.replace('admin.html');
    return;
  }

  const isPetugas = user.role === 'petugas';
  const roleLabel = isPetugas ? 'Petugas' : 'Peminjam';
  const esc = UI.escapeHtml;
  const fmtRp = UI.formatRupiah;
  const todayIso = UI.todayIso;
  const toast = (msg, type = 'success') => UI.showToast(msg, type);
  const openModal = UI.openModal;
  const closeModal = UI.closeModal;

  document.querySelectorAll('[data-close]').forEach((b) => b.addEventListener('click', () => closeModal(b.dataset.close)));
  const portalLabel = document.getElementById('sidebar-portal-label');
  if (portalLabel) portalLabel.textContent = isPetugas ? 'Panel Petugas' : 'Portal Peminjam';

  // Definisi grup menu ketat sesuai role
  const MENU_GROUPS = isPetugas
    ? [
        {
          group: 'Utama',
          items: [
            { id: 'ringkasan', label: 'Ringkasan', subtitle: 'Statistik inventaris dan aktivitas peminjaman terbaru.', icon: '<path stroke-linecap="round" stroke-linejoin="round" d="M3.75 6A2.25 2.25 0 016 3.75h2.25A2.25 2.25 0 0110.5 6v2.25a2.25 2.25 0 01-2.25 2.25H6a2.25 2.25 0 01-2.25-2.25V6zM3.75 15.75A2.25 2.25 0 016 13.5h2.25a2.25 2.25 0 012.25 2.25V18a2.25 2.25 0 01-2.25 2.25H6A2.25 2.25 0 013.75 18v-2.25zM13.5 6a2.25 2.25 0 012.25-2.25H18A2.25 2.25 0 0120.25 6v2.25A2.25 2.25 0 0118 10.5h-2.25a2.25 2.25 0 01-2.25-2.25V6zM13.5 15.75a2.25 2.25 0 012.25-2.25H18a2.25 2.25 0 012.25 2.25V18A2.25 2.25 0 0118 20.25h-2.25A2.25 2.25 0 0113.5 18v-2.25z"/>' },
          ],
        },
        {
          group: 'Inventaris',
          items: [
            { id: 'barang', label: 'Data Barang', subtitle: 'Lihat stok, kondisi barang, dan tambah barang inventaris.', icon: '<path stroke-linecap="round" stroke-linejoin="round" d="M21 7.5l-9-5.25L3 7.5m18 0l-9 5.25m9-5.25v9l-9 5.25M3 7.5l9 5.25M3 7.5v9l9 5.25m0-9v9"/>' },
          ],
        },
        {
          group: 'Transaksi',
          items: [
            { id: 'transaksi', label: 'Persetujuan & Kembali', subtitle: 'Setujui, tolak, dan proses pengembalian barang.', icon: '<path stroke-linecap="round" stroke-linejoin="round" d="M9 12h3.75M9 15h3.75M9 18h3.75m3 .75H18a2.25 2.25 0 002.25-2.25V6.108c0-1.135-.845-2.098-1.976-2.192a48.424 48.424 0 00-1.123-.08m-5.801 0c-.065.21-.1.433-.1.664 0 .414.336.75.75.75h4.5a.75.75 0 00.75-.75 2.25 2.25 0 00-.1-.664m-5.8 0A2.251 2.251 0 0113.5 2.25H15c1.012 0 1.867.668 2.15 1.586m-5.8 0c-.376.023-.75.05-1.124.08C9.095 4.01 8.25 4.973 8.25 6.108V8.25m0 0H4.875c-.621 0-1.125.504-1.125 1.125v11.25c0 .621.504 1.125 1.125 1.125h9.75c.621 0 1.125-.504 1.125-1.125V9.375c0-.621-.504-1.125-1.125-1.125H8.25z"/>' },
          ],
        },
        {
          group: 'Laporan & Akun',
          items: [
            { id: 'laporan', label: 'Laporan', subtitle: 'Lihat laporan peminjaman, pengembalian, inventaris, dan keterlambatan.', icon: '<path stroke-linecap="round" stroke-linejoin="round" d="M3 13.125C3 12.504 3.504 12 4.125 12h2.25c.621 0 1.125.504 1.125 1.125v6.75C7.5 20.496 6.996 21 6.375 21h-2.25A1.125 1.125 0 013 19.875v-6.75zM9.75 8.625c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125v11.25c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 01-1.125-1.125V8.625zM16.5 4.125c0-.621.504-1.125 1.125-1.125h2.25C20.496 3 21 3.504 21 4.125v15.75c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 01-1.125-1.125V4.125z"/>' },
            { id: 'profil', label: 'Profil Saya', subtitle: 'Perbarui informasi akun dan password Anda.', icon: '<path stroke-linecap="round" stroke-linejoin="round" d="M15.75 6a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0zM4.501 20.118a7.5 7.5 0 0114.998 0A17.933 17.933 0 0112 21.75c-2.676 0-5.216-.584-7.499-1.632z"/>' },
          ],
        },
      ]
    : [
        {
          group: 'Utama',
          items: [
            { id: 'ringkasan', label: 'Ringkasan', subtitle: 'Pantau kuota pinjam aktif dan status pengajuan Anda.', icon: '<path stroke-linecap="round" stroke-linejoin="round" d="M3.75 6A2.25 2.25 0 016 3.75h2.25A2.25 2.25 0 0110.5 6v2.25a2.25 2.25 0 01-2.25 2.25H6a2.25 2.25 0 01-2.25-2.25V6zM3.75 15.75A2.25 2.25 0 016 13.5h2.25a2.25 2.25 0 012.25 2.25V18a2.25 2.25 0 01-2.25 2.25H6A2.25 2.25 0 013.75 18v-2.25zM13.5 6a2.25 2.25 0 012.25-2.25H18A2.25 2.25 0 0120.25 6v2.25A2.25 2.25 0 0118 10.5h-2.25a2.25 2.25 0 01-2.25-2.25V6zM13.5 15.75a2.25 2.25 0 012.25-2.25H18a2.25 2.25 0 012.25 2.25V18A2.25 2.25 0 0118 20.25h-2.25A2.25 2.25 0 0113.5 18v-2.25z"/>' },
          ],
        },
        {
          group: 'Peminjaman',
          items: [
            { id: 'barang', label: 'Katalog Barang', subtitle: 'Jelajahi barang tersedia dan ajukan peminjaman.', icon: '<path stroke-linecap="round" stroke-linejoin="round" d="M21 7.5l-9-5.25L3 7.5m18 0l-9 5.25m9-5.25v9l-9 5.25M3 7.5l9 5.25M3 7.5v9l9 5.25m0-9v9"/>' },
            { id: 'transaksi', label: 'Riwayat & Denda', subtitle: 'Lihat status pengajuan, riwayat pinjam, dan informasi denda.', icon: '<path stroke-linecap="round" stroke-linejoin="round" d="M12 6v6h4.5m4.5 0a9 9 0 11-18 0 9 9 0 0118 0z"/>' },
          ],
        },
        {
          group: 'Akun',
          items: [
            { id: 'profil', label: 'Profil Saya', subtitle: 'Perbarui nama lengkap, nomor telepon, atau password Anda.', icon: '<path stroke-linecap="round" stroke-linejoin="round" d="M15.75 6a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0zM4.501 20.118a7.5 7.5 0 0114.998 0A17.933 17.933 0 0112 21.75c-2.676 0-5.216-.584-7.499-1.632z"/>' },
          ],
        },
      ];

  const SECTION_META = {};
  const allowedSections = [];
  const navEl = document.getElementById('role-sidebar-nav');
  if (navEl) {
    navEl.innerHTML = MENU_GROUPS.map((g, gi) => {
      const header = `<p class="sidebar-group-label px-3 pb-1.5 ${gi > 0 ? 'pt-4' : ''} text-[11px] font-semibold uppercase tracking-wider text-emerald-300/70">${esc(g.group)}</p>`;
      const btns = g.items.map((item) => {
        allowedSections.push(item.id);
        SECTION_META[item.id] = {
          title: item.label,
          subtitle: item.subtitle,
          breadcrumb: [roleLabel, g.group, item.label],
        };
        return `
          <button type="button" data-section="${item.id}" title="${esc(item.label)}" class="nav-btn flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-left text-sm font-semibold transition">
            <svg class="h-5 w-5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8">${item.icon}</svg>
            <span class="sidebar-text">${esc(item.label)}</span>
          </button>
        `;
      }).join('');
      return header + btns;
    }).join('');
  }

  if (isPetugas) {
    document.getElementById('btn-petugas-add-barang')?.classList.remove('hidden');
  }

  function switchTab(id) {
    document.querySelectorAll('.nav-btn[data-section]').forEach((btn) => {
      const active = btn.dataset.section === id;
      btn.className = `nav-btn flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-left text-sm font-semibold transition ${
        active ? 'bg-white/15 text-white shadow-sm ring-1 ring-white/20 backdrop-blur-sm' : 'text-emerald-100/80 hover:bg-white/10 hover:text-white'
      }`;
    });

    ['ringkasan', 'barang', 'transaksi', 'laporan', 'profil'].forEach((sec) => {
      document.getElementById(`tab-${sec}`)?.classList.toggle('hidden', sec !== id);
    });

    const meta = SECTION_META[id] || SECTION_META.ringkasan;
    AppLayout.setHeader(meta);

    if (id === 'ringkasan') loadDashboard();
    if (id === 'barang') loadBarang();
    if (id === 'transaksi') loadTransaksi();
    if (id === 'laporan' && isPetugas) loadLaporan('peminjaman');
    if (id === 'profil') fillProfile();
  }

  const layoutCtrl = AppLayout.init({
    user,
    allowedSections,
    defaultSection: 'ringkasan',
    onNavigate: (sec) => switchTab(sec),
    onOpenProfile: () => layoutCtrl.navigate('profil', { push: true }),
    onLogout: async () => {
      try { await api('/logout', { method: 'POST' }); } catch {}
      localStorage.removeItem('api_token');
      localStorage.removeItem('current_user');
      window.location.replace('login.html');
    },
  });

  document.getElementById('panel-primary-link')?.addEventListener('click', () => {
    layoutCtrl.navigate('transaksi', { push: true });
  });

  async function loadDashboard() {
    try {
      const res = await api('/dashboard');
      const s = res.data.statistics || {};

      const cards = isPetugas
        ? [
            {
              title: 'Pengajuan Menunggu',
              value: Number(s.menunggu || 0).toLocaleString('id-ID'),
              sub: 'Perlu verifikasi petugas',
              iconBg: 'bg-amber-50 text-amber-700',
              icon: '<path stroke-linecap="round" stroke-linejoin="round" d="M12 6v6h4.5m4.5 0a9 9 0 11-18 0 9 9 0 0118 0z"/>',
            },
            {
              title: 'Peminjaman Disetujui',
              value: Number(s.disetujui || 0).toLocaleString('id-ID'),
              sub: 'Transaksi sedang aktif',
              iconBg: 'bg-emerald-50 text-emerald-700',
              icon: '<path stroke-linecap="round" stroke-linejoin="round" d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z"/>',
            },
            {
              title: 'Peminjaman Ditolak',
              value: Number(s.ditolak || 0).toLocaleString('id-ID'),
              sub: `Total selesai: ${Number(s.total_pengembalian || 0)}`,
              iconBg: 'bg-red-50 text-red-600',
              icon: '<path stroke-linecap="round" stroke-linejoin="round" d="M9.75 9.75l4.5 4.5m0-4.5l-4.5 4.5M21 12a9 9 0 11-18 0 9 9 0 0118 0z"/>',
            },
            {
              title: 'Perlu Pengembalian',
              value: Number(s.perlu_dikembalikan || 0).toLocaleString('id-ID'),
              sub: `${Number(s.terlambat || 0)} melewati jatuh tempo`,
              iconBg: 'bg-teal-50 text-teal-700',
              icon: '<path stroke-linecap="round" stroke-linejoin="round" d="M9 15L3 9m0 0l6-6M3 9h12a6 6 0 010 12h-3"/>',
            },
          ]
        : [
            {
              title: 'Total Pengajuan',
              value: Number(s.total_pengajuan || 0).toLocaleString('id-ID'),
              sub: `Kuota aktif: ${s.pinjam_aktif ?? 0} / ${s.maks_pinjam_aktif ?? 3}`,
              iconBg: 'bg-emerald-50 text-emerald-700',
              icon: '<path stroke-linecap="round" stroke-linejoin="round" d="M9 12h3.75M9 15h3.75M9 18h3.75m3 .75H18a2.25 2.25 0 002.25-2.25V6.108c0-1.135-.845-2.098-1.976-2.192a48.424 48.424 0 00-1.123-.08"/>',
            },
            {
              title: 'Menunggu / Ditolak',
              value: `${Number(s.menunggu || 0)} / ${Number(s.ditolak || 0)}`,
              sub: 'Menunggu persetujuan / ditolak',
              iconBg: 'bg-amber-50 text-amber-700',
              icon: '<path stroke-linecap="round" stroke-linejoin="round" d="M12 6v6h4.5m4.5 0a9 9 0 11-18 0 9 9 0 0118 0z"/>',
            },
            {
              title: 'Sedang Dipinjam',
              value: `${Number(s.barang_dipinjam || 0)} unit`,
              sub: `${Number(s.disetujui || 0)} transaksi disetujui`,
              iconBg: 'bg-teal-50 text-teal-700',
              icon: '<path stroke-linecap="round" stroke-linejoin="round" d="M21 7.5l-9-5.25L3 7.5m18 0l-9 5.25m9-5.25v9l-9 5.25M3 7.5l9 5.25M3 7.5v9l9 5.25m0-9v9"/>',
            },
            {
              title: 'Keterlambatan & Denda',
              value: fmtRp(s.total_denda ?? 0),
              sub: Number(s.terlambat_aktif || 0) > 0 ? `${s.terlambat_aktif} pinjaman sedang terlambat` : 'Tidak ada keterlambatan aktif',
              iconBg: Number(s.terlambat_aktif || 0) > 0 ? 'bg-red-50 text-red-600' : 'bg-slate-100 text-slate-600',
              icon: '<path stroke-linecap="round" stroke-linejoin="round" d="M12 9v3.75m9-.75a9 9 0 11-18 0 9 9 0 0118 0zm-9 3.75h.008v.008H12v-.008z"/>',
            },
          ];

      document.getElementById('stats').innerHTML = cards.map((c) => `
        <article class="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
          <div class="flex items-center justify-between">
            <p class="text-xs font-semibold uppercase tracking-wider text-slate-400">${esc(c.title)}</p>
            <span class="flex h-9 w-9 items-center justify-center rounded-xl ${c.iconBg}">
              <svg class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8">${c.icon}</svg>
            </span>
          </div>
          <p class="mt-3 text-2xl font-extrabold tracking-tight text-slate-900">${esc(c.value)}</p>
          <p class="mt-1.5 text-xs text-slate-500">${esc(c.sub)}</p>
        </article>
      `).join('');

      const primaryTitle = document.getElementById('panel-primary-title');
      const secondaryTitle = document.getElementById('panel-secondary-title');
      const recentEl = document.getElementById('recent');
      const secEl = document.getElementById('secondary-panel');
      const rows = res.data.recent_peminjaman || [];

      if (isPetugas) {
        if (primaryTitle) primaryTitle.textContent = 'Daftar Pengajuan & Transaksi Terbaru';
        if (secondaryTitle) secondaryTitle.textContent = 'Aktivitas Pekerjaan';

        recentEl.innerHTML = rows.length
          ? `<table class="w-full text-left text-xs sm:text-sm">
              <thead class="border-b bg-slate-50/70 text-[11px] font-semibold uppercase text-slate-400">
                <tr><th class="px-4 py-2.5">Peminjam</th><th class="px-3 py-2.5">Barang</th><th class="px-3 py-2.5">Rencana Kembali</th><th class="px-4 py-2.5 text-right">Status</th></tr>
              </thead>
              <tbody class="divide-y divide-slate-100">
                ${rows.map((x) => `
                  <tr class="hover:bg-slate-50/70">
                    <td class="px-4 py-3 font-semibold text-slate-900">${esc(x.nama_lengkap)}</td>
                    <td class="px-3 py-3 text-slate-600">${esc(x.nama_barang)} <span class="text-slate-400">(${Number(x.jumlah || 1)})</span></td>
                    <td class="px-3 py-3 text-xs text-slate-500">${esc(x.tgl_kembali_rencana || x.tgl_pinjam)}</td>
                    <td class="px-4 py-3 text-right">${UI.badgeStatusPinjam(x.status)}</td>
                  </tr>
                `).join('')}
              </tbody>
            </table>`
          : '<div class="px-5 py-10 text-center text-xs text-slate-400">Belum ada pengajuan peminjaman.</div>';

        const logs = res.data.recent_aktivitas || [];
        secEl.innerHTML = logs.length
          ? logs.map((l) => `
              <div class="py-3">
                <div class="flex items-center justify-between gap-2">
                  <span class="text-xs font-bold text-slate-800">${esc(l.nama_lengkap)}</span>
                  <span class="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-600">${esc(l.aktivitas)}</span>
                </div>
                <p class="mt-0.5 text-xs text-slate-500">${esc(l.keterangan || '-')}</p>
                <p class="mt-0.5 font-mono text-[10px] text-slate-400">${esc(l.waktu)}</p>
              </div>
            `).join('')
          : '<div class="py-10 text-center text-xs text-slate-400">Belum ada aktivitas pekerjaan.</div>';
      } else {
        if (primaryTitle) primaryTitle.textContent = 'Riwayat Peminjaman Terbaru';
        if (secondaryTitle) secondaryTitle.textContent = 'Barang Sedang Dipinjam & Jadwal Kembali';

        recentEl.innerHTML = rows.length
          ? `<table class="w-full text-left text-xs sm:text-sm">
              <thead class="border-b bg-slate-50/70 text-[11px] font-semibold uppercase text-slate-400">
                <tr><th class="px-4 py-2.5">Barang</th><th class="px-3 py-2.5">Jadwal</th><th class="px-3 py-2.5">Denda</th><th class="px-4 py-2.5 text-right">Status</th></tr>
              </thead>
              <tbody class="divide-y divide-slate-100">
                ${rows.map((x) => `
                  <tr class="hover:bg-slate-50/70">
                    <td class="px-4 py-3 font-semibold text-slate-900">${esc(x.nama_barang)} <span class="text-xs font-normal text-slate-400">(${Number(x.jumlah || 1)} unit)</span></td>
                    <td class="px-3 py-3 text-xs text-slate-500">
                      <div>Pinjam: ${esc(x.tgl_pinjam)}</div>
                      <div>Kembali: ${esc(x.tgl_kembali || x.tgl_kembali_rencana)}</div>
                    </td>
                    <td class="px-3 py-3 text-xs font-semibold ${Number(x.denda || 0) > 0 ? 'text-red-600' : 'text-slate-500'}">${Number(x.denda || 0) > 0 ? fmtRp(x.denda) : '-'}</td>
                    <td class="px-4 py-3 text-right">${UI.badgeStatusPinjam(x.status)}</td>
                  </tr>
                `).join('')}
              </tbody>
            </table>`
          : '<div class="px-5 py-10 text-center text-xs text-slate-400">Anda belum memiliki riwayat peminjaman. Buka Katalog Barang untuk mulai meminjam.</div>';

        const activeLoans = res.data.active_loans || [];
        secEl.innerHTML = activeLoans.length
          ? activeLoans.map((a) => {
              const late = Number(a.hari_terlambat || 0);
              return `
                <div class="py-3.5">
                  <div class="flex items-start justify-between gap-2">
                    <div>
                      <p class="text-xs font-bold text-slate-900">${esc(a.nama_barang)} <span class="font-normal text-slate-500">(${Number(a.jumlah)} unit)</span></p>
                      <p class="mt-0.5 text-xs text-slate-500">Batas kembali: <strong class="text-slate-700">${esc(a.tgl_kembali_rencana)}</strong></p>
                    </div>
                    ${late > 0
                      ? `<span class="ds-badge ds-badge-danger">Terlambat ${late} hr</span>`
                      : '<span class="ds-badge ds-badge-success">Aktif</span>'}
                  </div>
                  ${late > 0
                    ? `<p class="mt-1.5 text-xs font-semibold text-red-600">Estimasi denda: ${fmtRp(a.estimasi_denda)}</p>`
                    : ''}
                </div>
              `;
            }).join('')
          : '<div class="py-10 text-center text-xs text-slate-400">Tidak ada barang yang sedang dipinjam saat ini.</div>';
      }
    } catch (e) {
      document.getElementById('recent').innerHTML = `<div class="p-6 text-center text-xs text-red-600">${esc(e.message)}</div>`;
    }
  }

  async function loadKategoriSelects() {
    try {
      const res = await api('/kategori');
      const cats = res.data || [];
      document.getElementById('brg-kategori').innerHTML = '<option value="">Semua Kategori</option>' +
        cats.map((c) => `<option value="${c.id_kategori}">${esc(c.nama_kategori)}</option>`).join('');
      document.getElementById('pb-kategori').innerHTML = cats.map((c) => `<option value="${c.id_kategori}">${esc(c.nama_kategori)}</option>`).join('');
    } catch {}
  }

  let brgPage = 1;
  async function loadBarang() {
    const p = new URLSearchParams({ page: String(brgPage) });
    const q = document.getElementById('brg-search').value.trim();
    const k = document.getElementById('brg-kategori').value;
    const kon = document.getElementById('brg-kondisi').value;
    if (q) p.set('search', q);
    if (k) p.set('id_kategori', k);
    if (kon) p.set('kondisi', kon);

    const wrap = document.getElementById('brg-list');
    wrap.innerHTML = `<table class="w-full"><tbody>${UI.renderSkeletonRows(6, 4)}</tbody></table>`;
    try {
      const res = await api(`/barang?${p.toString()}`);
      const items = res.data?.items || [];
      if (!items.length) {
        wrap.innerHTML = `<table class="w-full"><tbody>${UI.renderEmptyState(6, 'Tidak ada barang ditemukan', 'Coba ubah filter pencarian atau klik Reset Filter.')}</tbody></table>`;
        UI.renderPagination('brg-pagination', res.data?.pagination, (pg) => { brgPage = pg; loadBarang(); });
        return;
      }
      wrap.innerHTML = `
        <table class="w-full text-left text-sm">
          <thead class="border-b bg-slate-50 text-xs font-semibold uppercase text-slate-500">
            <tr><th class="px-4 py-3">Kode / Barcode</th><th class="px-4 py-3">Nama Barang</th><th class="px-4 py-3">Kategori</th><th class="px-4 py-3">Stok</th><th class="px-4 py-3">Kondisi</th><th class="px-4 py-3 text-right">Aksi</th></tr>
          </thead>
          <tbody class="divide-y divide-slate-100">
            ${items.map((b) => `
              <tr class="hover:bg-slate-50/70">
                <td class="px-4 py-3 font-mono text-xs">${esc(b.kode_barang)}<div class="text-[11px] text-slate-400">${esc(b.barcode || '')}</div></td>
                <td class="px-4 py-3"><button type="button" data-pub-detail="${b.id_barang}" class="text-left font-semibold text-slate-900 hover:text-emerald-700">${esc(b.nama_barang)}</button></td>
                <td class="px-4 py-3 text-slate-600">${esc(b.nama_kategori)}</td>
                <td class="px-4 py-3 font-bold">${Number(b.stok)}</td>
                <td class="px-4 py-3">${UI.badgeKondisi(b.kondisi)}</td>
                <td class="px-4 py-3 text-right space-x-1 whitespace-nowrap">
                  <button type="button" data-pub-detail="${b.id_barang}" class="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50">Detail</button>
                  ${!isPetugas ? `<button type="button" data-pinjam="${b.id_barang}" data-nama="${esc(b.nama_barang)}" data-stok="${b.stok}" ${Number(b.stok) < 1 ? 'disabled' : ''} class="rounded-lg bg-emerald-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-800 disabled:opacity-40">Pinjam</button>` : ''}
                </td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      `;

      let availableCatalog = items.filter((it) => Number(it.stok) > 0);
      let pinjamRows = [];
      let activeLoanCount = 0;

      const updatePinjamSummary = () => {
        const box = document.getElementById('pinjam-summary');
        const btn = document.getElementById('btn-submit-pinjam');
        const addBtn = document.getElementById('btn-add-pinjam-row');
        const quotaBox = document.getElementById('pinjam-quota-banner');
        const t1 = document.getElementById('pinjam-tgl').value;
        const t2 = document.getElementById('pinjam-kembali').value;
        const maxAllowed = Math.max(0, 3 - activeLoanCount);

        if (quotaBox) {
          quotaBox.className = maxAllowed <= 0
            ? 'rounded-xl border border-red-200 bg-red-50 px-3.5 py-2 text-xs font-semibold text-red-700'
            : 'rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs text-slate-700';
          quotaBox.innerHTML = maxAllowed <= 0
            ? `Kuota aktif Anda sudah penuh (<strong>${activeLoanCount}/3</strong>). Selesaikan atau kembalikan pinjaman terlebih dahulu.`
            : `Kuota peminjaman aktif: <strong>${activeLoanCount}/3</strong> • Anda dapat mengajukan maksimal <strong>${maxAllowed} barang</strong> sekaligus.`;
        }
        if (addBtn) {
          const canAddMore = maxAllowed > 0 && pinjamRows.length < maxAllowed && pinjamRows.length < availableCatalog.length;
          addBtn.disabled = !canAddMore;
          addBtn.textContent = pinjamRows.length >= maxAllowed && maxAllowed > 0 ? `Batas ${maxAllowed} Barang` : '+ Tambah Barang';
        }
        if (!box) return;

        if (maxAllowed <= 0) {
          box.className = 'rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-semibold text-red-700';
          box.textContent = 'Tidak dapat mengajukan karena sudah mencapai batas maksimal 3 barang aktif.';
          if (btn) btn.disabled = true;
          return;
        }
        if (!pinjamRows.length) {
          box.className = 'rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs font-semibold text-amber-800';
          box.textContent = 'Pilih minimal 1 barang untuk diajukan.';
          if (btn) btn.disabled = true;
          return;
        }
        if (t1 && t2 && t2 < t1) {
          box.className = 'rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-semibold text-red-700';
          box.textContent = 'Tanggal rencana kembali tidak boleh lebih awal dari tanggal pinjam.';
          if (btn) btn.disabled = true;
          return;
        }

        const seen = new Set();
        let totalUnits = 0;
        for (const r of pinjamRows) {
          const item = availableCatalog.find((x) => Number(x.id_barang) === Number(r.id_barang));
          if (!item) {
            box.className = 'rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-semibold text-red-700';
            box.textContent = 'Pilih barang yang valid pada setiap baris.';
            if (btn) btn.disabled = true;
            return;
          }
          if (seen.has(Number(r.id_barang))) {
            box.className = 'rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-semibold text-red-700';
            box.textContent = `Barang "${item.nama_barang}" tidak boleh dipilih dua kali.`;
            if (btn) btn.disabled = true;
            return;
          }
          seen.add(Number(r.id_barang));
          if (r.jumlah < 1 || r.jumlah > Number(item.stok)) {
            box.className = 'rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-semibold text-red-700';
            box.textContent = `Jumlah "${item.nama_barang}" harus antara 1 sampai ${item.stok} unit.`;
            if (btn) btn.disabled = true;
            return;
          }
          totalUnits += Number(r.jumlah);
        }

        let durasi = 0;
        if (t1 && t2) {
          durasi = Math.max(0, Math.floor((new Date(`${t2}T00:00:00`) - new Date(`${t1}T00:00:00`)) / 86400000));
        }
        box.className = 'rounded-xl border border-emerald-200 bg-emerald-50/60 px-3.5 py-2.5 text-xs text-emerald-900';
        box.innerHTML = `<div class="font-bold">Ringkasan: ${pinjamRows.length} barang (${totalUnits} unit) • Durasi ${durasi} hari • Kuota: ${activeLoanCount + pinjamRows.length}/3</div><div class="mt-0.5 text-[11px] text-emerald-800">${esc(t1 || '-')} s/d ${esc(t2 || '-')} (denda keterlambatan Rp2.000/hari/unit).</div>`;
        if (btn) btn.disabled = false;
      };

      const renderPinjamRows = () => {
        const listEl = document.getElementById('pinjam-items-list');
        if (!listEl) return;
        listEl.innerHTML = pinjamRows.map((row, idx) => {
          const pickedOthers = new Set(pinjamRows.filter((_, i) => i !== idx).map((r) => Number(r.id_barang)));
          const currentItem = availableCatalog.find((x) => Number(x.id_barang) === Number(row.id_barang));
          const maxStok = Number(currentItem?.stok || 1);
          const opts = availableCatalog.map((b) => {
            const bid = Number(b.id_barang);
            const selected = bid === Number(row.id_barang) ? 'selected' : '';
            const disabled = pickedOthers.has(bid) ? 'disabled' : '';
            return `<option value="${bid}" ${selected} ${disabled}>${esc(b.nama_barang)} (Stok: ${Number(b.stok)})</option>`;
          }).join('');
          return `
            <div class="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50/70 p-2" data-pinjam-row="${idx}">
              <select data-row-item="${idx}" class="ds-select !min-h-[38px] !py-1.5 flex-1 text-xs">${opts}</select>
              <input data-row-qty="${idx}" type="number" min="1" max="${maxStok}" value="${Number(row.jumlah)}" class="ds-input !min-h-[38px] !w-20 !py-1.5 text-center text-xs font-semibold" title="Jumlah unit">
              ${pinjamRows.length > 1 ? `<button type="button" data-row-remove="${idx}" title="Hapus barang" class="rounded-lg border border-red-200 bg-white px-2 py-1.5 text-xs font-bold text-red-600 hover:bg-red-50">&times;</button>` : ''}
            </div>
          `;
        }).join('');

        listEl.querySelectorAll('[data-row-item]').forEach((sel) => {
          sel.addEventListener('change', () => {
            const i = Number(sel.dataset.rowItem);
            pinjamRows[i].id_barang = Number(sel.value);
            const it = availableCatalog.find((x) => Number(x.id_barang) === pinjamRows[i].id_barang);
            if (it && pinjamRows[i].jumlah > Number(it.stok)) pinjamRows[i].jumlah = Number(it.stok);
            renderPinjamRows();
          });
        });
        listEl.querySelectorAll('[data-row-qty]').forEach((inp) => {
          inp.addEventListener('input', () => {
            const i = Number(inp.dataset.rowQty);
            pinjamRows[i].jumlah = Number(inp.value || 0);
            updatePinjamSummary();
          });
        });
        listEl.querySelectorAll('[data-row-remove]').forEach((rm) => {
          rm.addEventListener('click', () => {
            pinjamRows.splice(Number(rm.dataset.rowRemove), 1);
            renderPinjamRows();
          });
        });
        updatePinjamSummary();
      };

      const openPinjamModal = async (id, nama, stok) => {
        try {
          const [dashRes, catRes] = await Promise.all([api('/dashboard'), api('/barang?page=1')]);
          activeLoanCount = Number(dashRes.data?.statistics?.pinjam_aktif || 0);
          const fetched = (catRes.data?.items || []).filter((it) => Number(it.stok) > 0);
          if (fetched.length) availableCatalog = fetched;
        } catch {
          // Gunakan katalog halaman saat ini bila gagal refresh
        }
        const clickedId = Number(id);
        if (!availableCatalog.some((x) => Number(x.id_barang) === clickedId) && Number(stok) > 0) {
          availableCatalog.unshift({ id_barang: clickedId, nama_barang: nama, stok: Number(stok) });
        }
        pinjamRows = Math.max(0, 3 - activeLoanCount) > 0 ? [{ id_barang: clickedId, jumlah: 1 }] : [];
        document.getElementById('pinjam-tgl').value = todayIso();
        const tomorrow = new Date(Date.now() + 86400000 * 2).toISOString().slice(0, 10);
        document.getElementById('pinjam-kembali').value = tomorrow;
        document.getElementById('pinjam-catatan').value = '';
        const chk = document.getElementById('pinjam-confirm-chk');
        if (chk) chk.checked = false;

        document.getElementById('pinjam-tgl').oninput = updatePinjamSummary;
        document.getElementById('pinjam-kembali').oninput = updatePinjamSummary;
        const addBtn = document.getElementById('btn-add-pinjam-row');
        if (addBtn) {
          addBtn.onclick = () => {
            const maxAllowed = Math.max(0, 3 - activeLoanCount);
            if (pinjamRows.length >= maxAllowed) return;
            const picked = new Set(pinjamRows.map((r) => Number(r.id_barang)));
            const nextItem = availableCatalog.find((x) => !picked.has(Number(x.id_barang)));
            if (!nextItem) {
              toast('Semua barang yang tersedia sudah dipilih.', 'warning');
              return;
            }
            pinjamRows.push({ id_barang: Number(nextItem.id_barang), jumlah: 1 });
            renderPinjamRows();
          };
        }
        window.__getPinjamRows = () => pinjamRows.map((r) => ({ id_barang: Number(r.id_barang), jumlah: Number(r.jumlah) }));
        renderPinjamRows();
        openModal('modal-pinjam');
      };

      wrap.querySelectorAll('[data-pinjam]').forEach((btn) => {
        btn.addEventListener('click', () => openPinjamModal(btn.dataset.pinjam, btn.dataset.nama, btn.dataset.stok));
      });

      wrap.querySelectorAll('[data-pub-detail]').forEach((btn) => {
        btn.addEventListener('click', async () => {
          try {
            const detailRes = await api(`/barang/${btn.dataset.pubDetail}`);
            const item = detailRes.data;
            document.getElementById('pub-detail-nama').textContent = item.nama_barang;
            document.getElementById('pub-detail-kode').textContent = item.kode_barang;
            document.getElementById('pub-detail-barcode').textContent = item.barcode || item.kode_barang;
            document.getElementById('pub-detail-kat').textContent = item.nama_kategori || '-';
            document.getElementById('pub-detail-stok').textContent = `${Number(item.stok)} unit`;
            document.getElementById('pub-detail-kondisi').innerHTML = UI.badgeKondisi(item.kondisi);
            document.getElementById('pub-detail-ket').textContent = item.keterangan || 'Tidak ada keterangan.';
            const pinjamBtn = document.getElementById('pub-detail-pinjam-btn');
            if (pinjamBtn) {
              if (!isPetugas && Number(item.stok) > 0) {
                pinjamBtn.classList.remove('hidden');
                pinjamBtn.onclick = () => {
                  closeModal('modal-detail-barang-pub');
                  openPinjamModal(item.id_barang, item.nama_barang, item.stok);
                };
              } else {
                pinjamBtn.classList.add('hidden');
              }
            }
            openModal('modal-detail-barang-pub');
          } catch (err) { toast(err.message, 'error'); }
        });
      });

      UI.renderPagination('brg-pagination', res.data?.pagination, (pg) => { brgPage = pg; loadBarang(); });
    } catch (e) {
      wrap.innerHTML = `<p class="p-6 text-center text-sm text-red-600">${esc(e.message)}</p>`;
    }
  }

  let trxPage = 1;
  const trxCache = new Map();
  let activePetugasReturn = null;

  function updatePetugasFinePreview() {
    const box = document.getElementById('pk-fine-box');
    const loan = activePetugasReturn;
    const tgl = document.getElementById('pk-tgl')?.value || '';
    if (!box || !loan) return;
    if (tgl && loan.tgl_pinjam && tgl < loan.tgl_pinjam) {
      box.className = 'rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-semibold text-red-700';
      box.textContent = `Tanggal kembali tidak boleh lebih awal dari tanggal pinjam (${loan.tgl_pinjam}).`;
      return;
    }
    const { lateDays, fine } = UI.estimateReturnFine(loan.tgl_kembali_rencana, tgl, loan.jumlah);
    if (lateDays > 0) {
      box.className = 'rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-900';
      box.innerHTML = `<div class="font-bold">Terlambat ${lateDays} hari — Estimasi Denda: ${fmtRp(fine)}</div><div class="mt-0.5 text-[11px] text-amber-800">Tarif Rp2.000/hari/unit (dihitung final oleh database).</div>`;
    } else {
      box.className = 'rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs text-emerald-800';
      box.innerHTML = '<div class="font-bold">Tepat Waktu — Estimasi Denda: Rp0</div>';
    }
  }

  async function openTrxDetail(id) {
    try {
      const res = await api(`/peminjaman/${id}`);
      const p = res.data;
      document.getElementById('td-title').textContent = `Peminjaman #${p.id_peminjaman}`;
      document.getElementById('td-peminjam').textContent = p.nama_peminjam;
      document.getElementById('td-status').innerHTML = UI.badgeStatusPinjam(p.status);
      document.getElementById('td-barang').textContent = p.nama_barang;
      document.getElementById('td-jumlah').textContent = `${Number(p.jumlah)} unit`;
      document.getElementById('td-pinjam').textContent = p.tgl_pinjam;
      document.getElementById('td-rencana').textContent = p.tgl_kembali_rencana;
      const retTxt = p.tgl_kembali ? ` | Kembali: ${p.tgl_kembali}, Denda: ${fmtRp(p.denda || 0)}` : '';
      document.getElementById('td-catatan').textContent = `Petugas: ${p.nama_petugas || '-'} • Catatan: ${p.catatan || '-'}${retTxt}`;
      const notaBtn = document.getElementById('td-cetak-nota-btn');
      if (notaBtn) {
        notaBtn.onclick = () => {
          closeModal('modal-trx-detail');
          UI.openNotaPeminjaman(Number(p.id_peminjaman));
        };
      }
      openModal('modal-trx-detail');
    } catch (e) { toast(e.message, 'error'); }
  }

  async function loadTransaksi() {
    const p = new URLSearchParams({ page: String(trxPage) });
    const q = document.getElementById('trx-search').value.trim();
    const st = document.getElementById('trx-status').value;
    if (q) p.set('q', q);
    if (st) p.set('status', st);

    const wrap = document.getElementById('trx-list');
    wrap.innerHTML = `<table class="w-full"><tbody>${UI.renderSkeletonRows(7, 4)}</tbody></table>`;
    try {
      const res = await api(`/peminjaman?${p.toString()}`);
      const items = res.data?.items || [];
      trxCache.clear();
      items.forEach((x) => trxCache.set(Number(x.id_peminjaman), x));

      if (!items.length) {
        wrap.innerHTML = `<table class="w-full"><tbody>${UI.renderEmptyState(7, 'Belum ada data peminjaman', 'Coba ubah filter status atau kata kunci pencarian.')}</tbody></table>`;
        UI.renderPagination('trx-pagination', res.data?.pagination, (pg) => { trxPage = pg; loadTransaksi(); });
        return;
      }
      wrap.innerHTML = `
        <table class="w-full text-left text-sm">
          <thead class="border-b bg-slate-50 text-xs font-semibold uppercase text-slate-500">
            <tr><th class="px-4 py-3">ID</th><th class="px-4 py-3">Peminjam</th><th class="px-4 py-3">Barang</th><th class="px-4 py-3">Jml</th><th class="px-4 py-3">Tanggal</th><th class="px-4 py-3">Status / Denda</th><th class="px-4 py-3 text-right">Aksi</th></tr>
          </thead>
          <tbody class="divide-y divide-slate-100">
            ${items.map((x) => {
              let act = `<button type="button" data-trx-detail="${x.id_peminjaman}" class="rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50">Detail</button>
                         <button type="button" data-trx-nota="${x.id_peminjaman}" class="rounded-lg border border-emerald-200 bg-emerald-50/70 px-2.5 py-1 text-xs font-semibold text-emerald-800 hover:bg-emerald-100">Nota</button>`;
              if (isPetugas) {
                if (x.status === 'menunggu') {
                  act += ` <button type="button" data-acc="${x.id_peminjaman}" class="rounded-lg bg-emerald-700 px-2.5 py-1 text-xs font-semibold text-white hover:bg-emerald-800">Setujui</button>
                           <button type="button" data-rej="${x.id_peminjaman}" class="rounded-lg border border-red-200 px-2.5 py-1 text-xs font-semibold text-red-600 hover:bg-red-50">Tolak</button>`;
                } else if (x.status === 'disetujui') {
                  act += ` <button type="button" data-ret="${x.id_peminjaman}" class="rounded-lg border border-emerald-300 bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-800 hover:bg-emerald-100">Kembali</button>`;
                }
              }
              return `
                <tr class="hover:bg-slate-50/70">
                  <td class="px-4 py-3 font-mono text-xs text-slate-500">#${x.id_peminjaman}</td>
                  <td class="px-4 py-3">${esc(x.nama_peminjam)}</td>
                  <td class="px-4 py-3 font-semibold text-slate-900">${esc(x.nama_barang)}</td>
                  <td class="px-4 py-3">${Number(x.jumlah)}</td>
                  <td class="px-4 py-3 text-xs text-slate-500">${esc(x.tgl_pinjam)} s/d ${esc(x.tgl_kembali_rencana)}</td>
                  <td class="px-4 py-3 text-xs space-y-1">
                    <div>${UI.badgeStatusPinjam(x.status)}</div>
                    ${Number(x.denda || 0) > 0 ? `<div class="font-semibold text-red-600">Denda: ${fmtRp(x.denda)}</div>` : ''}
                    ${x.catatan ? `<div class="text-slate-400">${esc(x.catatan)}</div>` : ''}
                  </td>
                  <td class="px-4 py-3 text-right space-x-1 whitespace-nowrap">${act}</td>
                </tr>
              `;
            }).join('')}
          </tbody>
        </table>
      `;

      wrap.querySelectorAll('[data-trx-detail]').forEach((b) => b.addEventListener('click', () => openTrxDetail(Number(b.dataset.trxDetail))));
      wrap.querySelectorAll('[data-trx-nota]').forEach((b) => b.addEventListener('click', () => UI.openNotaPeminjaman(Number(b.dataset.trxNota))));

      if (isPetugas) {
        wrap.querySelectorAll('[data-acc]').forEach((b) => b.addEventListener('click', () => {
          const loan = trxCache.get(Number(b.dataset.acc));
          if (!loan) return;
          document.getElementById('pa-info').textContent = `Setujui pengajuan #${loan.id_peminjaman} oleh "${loan.nama_peminjam}" untuk "${loan.nama_barang}" (${Number(loan.jumlah)} unit)?`;
          const okBtn = document.getElementById('btn-pt-approve-ok');
          okBtn.onclick = async () => {
            if (okBtn.disabled) return;
            okBtn.disabled = true;
            try {
              await api(`/peminjaman/${loan.id_peminjaman}/setujui`, { method: 'POST' });
              closeModal('modal-petugas-approve');
              toast('Peminjaman berhasil disetujui');
              loadTransaksi();
              loadDashboard();
            } catch (e) { toast(e.message, 'error'); }
            finally { okBtn.disabled = false; }
          };
          openModal('modal-petugas-approve');
        }));

        wrap.querySelectorAll('[data-rej]').forEach((b) => b.addEventListener('click', () => {
          const loan = trxCache.get(Number(b.dataset.rej));
          document.getElementById('pt-id').value = b.dataset.rej;
          document.getElementById('pt-info').textContent = loan ? `Pengajuan #${loan.id_peminjaman} • ${loan.nama_peminjam} (${loan.nama_barang})` : '';
          document.getElementById('pt-catatan').value = '';
          openModal('modal-petugas-tolak');
        }));

        wrap.querySelectorAll('[data-ret]').forEach((b) => b.addEventListener('click', () => {
          const loan = trxCache.get(Number(b.dataset.ret));
          if (!loan) return;
          activePetugasReturn = loan;
          document.getElementById('pk-id').value = loan.id_peminjaman;
          document.getElementById('pk-info').textContent = `#${loan.id_peminjaman} • ${loan.nama_barang} (${loan.nama_peminjam}, ${Number(loan.jumlah)} unit • Jatuh tempo: ${loan.tgl_kembali_rencana})`;
          document.getElementById('pk-tgl').value = todayIso();
          document.getElementById('pk-kondisi').value = 'baik';
          document.getElementById('pk-catatan').value = '';
          updatePetugasFinePreview();
          openModal('modal-petugas-kembali');
        }));
      }
      UI.renderPagination('trx-pagination', res.data?.pagination, (pg) => { trxPage = pg; loadTransaksi(); });
    } catch (e) {
      wrap.innerHTML = `<p class="p-6 text-center text-sm text-red-600">${esc(e.message)}</p>`;
    }
  }

  let repType = 'peminjaman';
  let repPage = 1;
  let lastPetReportRows = [];
  const PET_REP_TITLES = {
    peminjaman: 'Laporan Peminjaman Barang',
    pengembalian: 'Laporan Pengembalian Barang',
    inventaris: 'Laporan Inventaris Barang',
    terlambat: 'Laporan Keterlambatan',
    denda: 'Laporan Denda Keterlambatan',
  };

  async function loadLaporan(type) {
    repType = type;
    document.querySelectorAll('.rep-btn').forEach((b) => {
      const act = b.dataset.rep === type;
      b.className = `rep-btn rounded-xl px-3.5 py-2 text-xs font-semibold ${act ? 'bg-emerald-700 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'}`;
    });
    const statusSel = document.getElementById('pet-rep-status');
    const pemSel = document.getElementById('pet-rep-peminjam');
    const startEl = document.getElementById('pet-rep-start');
    const endEl = document.getElementById('pet-rep-end');
    if (statusSel) statusSel.disabled = type !== 'peminjaman';
    if (pemSel) pemSel.disabled = !['peminjaman', 'pengembalian', 'terlambat', 'denda'].includes(type);
    if (startEl) startEl.disabled = type === 'inventaris';
    if (endEl) endEl.disabled = type === 'inventaris';

    const el = document.getElementById('rep-list');
    const sumEl = document.getElementById('rep-summary');
    el.innerHTML = `<table class="w-full"><tbody>${UI.renderSkeletonRows(6, 4)}</tbody></table>`;

    const p = new URLSearchParams({ page: String(repPage) });
    const q = document.getElementById('pet-rep-search')?.value.trim() || '';
    const s = startEl?.value || '';
    const en = endEl?.value || '';
    const st = statusSel?.value || '';
    const pem = pemSel?.value || '';
    if (q) p.set('q', q);
    if (s && type !== 'inventaris') p.set('start_date', s);
    if (en && type !== 'inventaris') p.set('end_date', en);
    if (st && type === 'peminjaman') p.set('status', st);
    if (pem && ['peminjaman', 'pengembalian', 'terlambat', 'denda'].includes(type)) p.set('peminjam', pem);

    const pt = document.getElementById('pet-print-title');
    const pp = document.getElementById('pet-print-period');
    const pd = document.getElementById('pet-print-date');
    if (pt) pt.textContent = PET_REP_TITLES[type] || 'Laporan';
    if (pp) pp.textContent = `Periode: ${s || en ? `${s || 'Awal'} s/d ${en || 'Sekarang'}` : 'Semua Periode'}${pem ? ` • Peminjam: ${pem}` : ''}`;
    if (pd) pd.textContent = `Tanggal cetak: ${new Date().toLocaleString('id-ID')}`;

    try {
      const res = await api(`/laporan/${type}?${p.toString()}`);
      const rows = res.data?.items || [];
      lastPetReportRows = rows;
      window.__lastPetReportSummary = res.data?.summary || null;
      if (pemSel && Array.isArray(res.data?.peminjam_options)) {
        const prev = pemSel.value;
        pemSel.innerHTML = '<option value="">Semua Peminjam</option>' +
          res.data.peminjam_options.map((n) => `<option value="${esc(n)}">${esc(n)}</option>`).join('');
        pemSel.value = prev;
      }
      if (sumEl) sumEl.innerHTML = UI.renderReportSummary(res.data?.summary);
      el.innerHTML = UI.renderReportTable(rows);
      UI.renderPagination('rep-pagination', res.data?.pagination, (pg) => { repPage = pg; loadLaporan(repType); });
    } catch (e) {
      lastPetReportRows = [];
      el.innerHTML = `<p class="p-6 text-center text-sm text-red-600">${esc(e.message)}</p>`;
    }
  }

  function fillProfile() {
    document.getElementById('prof-username').value = user.username || '';
    document.getElementById('prof-nama').value = user.nama_lengkap || '';
    document.getElementById('prof-telp').value = user.no_telp || '';
    document.getElementById('prof-password').value = '';
  }

  // Events
  document.getElementById('brg-search')?.addEventListener('input', () => { brgPage = 1; loadBarang(); });
  document.getElementById('brg-kategori')?.addEventListener('change', () => { brgPage = 1; loadBarang(); });
  document.getElementById('brg-kondisi')?.addEventListener('change', () => { brgPage = 1; loadBarang(); });
  document.getElementById('btn-reset-brg')?.addEventListener('click', () => {
    document.getElementById('brg-search').value = '';
    document.getElementById('brg-kategori').value = '';
    document.getElementById('brg-kondisi').value = '';
    brgPage = 1;
    loadBarang();
  });
  document.getElementById('trx-search')?.addEventListener('input', () => { trxPage = 1; loadTransaksi(); });
  document.getElementById('trx-status')?.addEventListener('change', () => { trxPage = 1; loadTransaksi(); });
  document.getElementById('btn-reset-trx')?.addEventListener('click', () => {
    document.getElementById('trx-search').value = '';
    document.getElementById('trx-status').value = '';
    trxPage = 1;
    loadTransaksi();
  });
  document.getElementById('btn-trx-refresh')?.addEventListener('click', loadTransaksi);
  document.getElementById('pk-tgl')?.addEventListener('input', updatePetugasFinePreview);
  document.querySelectorAll('.rep-btn').forEach((b) => b.addEventListener('click', () => { repPage = 1; loadLaporan(b.dataset.rep); }));
  document.getElementById('pet-rep-search')?.addEventListener('input', () => { repPage = 1; loadLaporan(repType); });
  document.getElementById('pet-rep-start')?.addEventListener('change', () => { repPage = 1; loadLaporan(repType); });
  document.getElementById('pet-rep-end')?.addEventListener('change', () => { repPage = 1; loadLaporan(repType); });
  document.getElementById('pet-rep-peminjam')?.addEventListener('change', () => { repPage = 1; loadLaporan(repType); });
  document.getElementById('pet-rep-status')?.addEventListener('change', () => { repPage = 1; loadLaporan(repType); });
  document.getElementById('btn-pet-reset-rep')?.addEventListener('click', () => {
    document.getElementById('pet-rep-search').value = '';
    document.getElementById('pet-rep-start').value = '';
    document.getElementById('pet-rep-end').value = '';
    document.getElementById('pet-rep-peminjam').value = '';
    document.getElementById('pet-rep-status').value = '';
    repPage = 1;
    loadLaporan(repType);
  });
  document.getElementById('btn-pet-export-csv')?.addEventListener('click', () => {
    UI.exportRowsCsv(lastPetReportRows, `laporan-${repType}-${todayIso()}.csv`);
  });
  document.getElementById('btn-pet-print-rep')?.addEventListener('click', () => {
    UI.exportReportPdf({
      title: PET_REP_TITLES[repType] || 'Laporan Sistem',
      period: document.getElementById('pet-print-period')?.textContent || 'Periode: Semua Periode',
      summary: window.__lastPetReportSummary || null,
      rows: lastPetReportRows,
      filename: `laporan-${repType}-${todayIso()}.pdf`,
      printedBy: user?.nama_lengkap || user?.username || 'Petugas Inventaris',
    });
  });
  document.getElementById('btn-petugas-add-barang')?.addEventListener('click', () => openModal('modal-petugas-barang'));

  document.getElementById('form-pinjam')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = document.getElementById('btn-submit-pinjam');
    if (btn?.disabled) return;
    const rows = typeof window.__getPinjamRows === 'function' ? window.__getPinjamRows() : [];
    if (!rows.length || rows.length > 3) {
      toast('Pilih 1 hingga maksimal 3 barang.', 'error');
      return;
    }
    if (btn) btn.disabled = true;
    try {
      await api('/peminjaman', {
        method: 'POST',
        body: {
          items: rows,
          tgl_pinjam: document.getElementById('pinjam-tgl').value,
          tgl_kembali_rencana: document.getElementById('pinjam-kembali').value,
          catatan: document.getElementById('pinjam-catatan').value.trim() || null,
        },
      });
      closeModal('modal-pinjam');
      toast(`Pengajuan ${rows.length} barang berhasil dikirim`);
      layoutCtrl.navigate('transaksi', { push: true });
    } catch (err) { toast(err.message, 'error'); }
    finally { if (btn) btn.disabled = false; }
  });

  document.getElementById('form-petugas-tolak')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = document.getElementById('btn-pt-tolak');
    if (btn?.disabled) return;
    if (btn) btn.disabled = true;
    const id = document.getElementById('pt-id').value;
    const catatan = document.getElementById('pt-catatan').value.trim();
    try {
      await api(`/peminjaman/${id}/tolak`, { method: 'POST', body: { catatan: catatan || null } });
      closeModal('modal-petugas-tolak');
      toast('Peminjaman berhasil ditolak');
      loadTransaksi();
      loadDashboard();
    } catch (err) { toast(err.message, 'error'); }
    finally { if (btn) btn.disabled = false; }
  });

  document.getElementById('form-petugas-barang')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      await api('/barang', {
        method: 'POST',
        body: {
          kode_barang: document.getElementById('pb-kode').value.trim(),
          id_kategori: Number(document.getElementById('pb-kategori').value),
          nama_barang: document.getElementById('pb-nama').value.trim(),
          stok: Number(document.getElementById('pb-stok').value),
          kondisi: document.getElementById('pb-kondisi').value,
          barcode: document.getElementById('pb-barcode').value.trim() || null,
        },
      });
      closeModal('modal-petugas-barang');
      toast('Barang ditambahkan');
      loadBarang();
    } catch (err) { toast(err.message, 'error'); }
  });

  document.getElementById('form-petugas-kembali')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = document.getElementById('btn-pk-submit');
    if (btn?.disabled) return;
    if (btn) btn.disabled = true;
    try {
      const res = await api('/pengembalian', {
        method: 'POST',
        body: {
          id_peminjaman: Number(document.getElementById('pk-id').value),
          tgl_kembali: document.getElementById('pk-tgl').value,
          kondisi_kembali: document.getElementById('pk-kondisi').value,
          catatan: document.getElementById('pk-catatan').value.trim() || null,
        },
      });
      closeModal('modal-petugas-kembali');
      toast(`Pengembalian berhasil (Denda: ${fmtRp(res.data?.denda || 0)})`);
      loadTransaksi();
      loadDashboard();
    } catch (err) { toast(err.message, 'error'); }
    finally { if (btn) btn.disabled = false; }
  });

  document.getElementById('profile-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const payload = {
      nama_lengkap: document.getElementById('prof-nama').value.trim(),
      no_telp: document.getElementById('prof-telp').value.trim() || null,
    };
    const pass = document.getElementById('prof-password').value;
    if (pass) payload.password = pass;
    try {
      const res = await api('/profile', { method: 'PUT', body: payload });
      user = res.data;
      localStorage.setItem('current_user', JSON.stringify(user));
      layoutCtrl.updateUserInfo(user);
      toast('Profil berhasil diperbarui');
      fillProfile();
    } catch (err) { toast(err.message, 'error'); }
  });

  loadKategoriSelects();
  layoutCtrl.navigate(layoutCtrl.getInitialSection(), { push: false });
})();
