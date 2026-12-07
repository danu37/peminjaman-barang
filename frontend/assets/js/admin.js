(() => {
  const token = localStorage.getItem('api_token');
  const currentUser = JSON.parse(localStorage.getItem('current_user') || 'null');
  if (!token || !currentUser) {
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
    reportType: 'peminjaman',
    categories: [],
    barangCache: new Map(),
    kategoriCache: new Map(),
    userCache: new Map(),
    activeLabelItem: null,
  };

  const SECTION_META = {
    barang: { title: 'Inventaris Barang & Barcode', subtitle: 'Kelola stok, tambah barang baru, generate dan cetak label barcode.' },
    kategori: { title: 'Manajemen Kategori', subtitle: 'Atur kategori inventaris agar pencarian dan laporan lebih rapi.' },
    peminjaman: { title: 'Transaksi Peminjaman', subtitle: 'Setujui, tolak, atau proses pengembalian transaksi peminjaman.' },
    pengembalian: { title: 'Riwayat Pengembalian', subtitle: 'Pantau barang yang telah kembali beserta keterlambatan dan denda.' },
    pengguna: { title: 'Manajemen Pengguna', subtitle: 'Tambah dan kelola akun Admin, Petugas, maupun Peminjam.' },
    laporan: { title: 'Laporan & Log Aktivitas', subtitle: 'Tinjau laporan peminjaman, inventaris, keterlambatan, dan log sistem.' },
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

  function confirmAction(title, message, onConfirm) {
    document.getElementById('confirm-title').textContent = title;
    document.getElementById('confirm-message').textContent = message;
    const okBtn = document.getElementById('confirm-ok-btn');
    const newBtn = okBtn.cloneNode(true);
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
    const map = {
      menunggu: 'bg-amber-50 text-amber-700 ring-amber-600/20',
      disetujui: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20',
      ditolak: 'bg-rose-50 text-rose-700 ring-rose-600/20',
      dikembalikan: 'bg-slate-100 text-slate-700 ring-slate-600/20',
    };
    const cls = map[status] || 'bg-slate-100 text-slate-700 ring-slate-500/20';
    return `<span class="inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ring-1 ${cls}">${escapeHtml(status)}</span>`;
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

  // Sidebar & Profil
  function initShell() {
    const nama = currentUser.nama_lengkap || currentUser.username || 'Admin';
    document.getElementById('admin-name').textContent = nama;
    document.getElementById('admin-role').textContent = currentUser.role;
    const initials = nama.split(/\s+/).slice(0, 2).map((w) => w[0]?.toUpperCase() || '').join('') || 'AD';
    document.getElementById('admin-avatar').textContent = initials;

    const sidebar = document.getElementById('admin-sidebar');
    const backdrop = document.getElementById('sidebar-backdrop');
    const toggleSidebar = (open) => {
      sidebar.classList.toggle('-translate-x-full', !open);
      backdrop.classList.toggle('hidden', !open);
    };
    document.getElementById('open-sidebar')?.addEventListener('click', () => toggleSidebar(true));
    document.getElementById('close-sidebar')?.addEventListener('click', () => toggleSidebar(false));
    backdrop?.addEventListener('click', () => toggleSidebar(false));

    document.querySelectorAll('.nav-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        switchSection(btn.dataset.section);
        toggleSidebar(false);
      });
    });

    document.getElementById('logout-btn')?.addEventListener('click', async () => {
      try { await api('/logout', { method: 'POST' }); } catch {}
      localStorage.removeItem('api_token');
      localStorage.removeItem('current_user');
      window.location.replace('login.html');
    });

    document.querySelectorAll('[data-close-modal]').forEach((btn) => {
      btn.addEventListener('click', () => closeModal(btn.dataset.closeModal));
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

    ['barang', 'kategori', 'peminjaman', 'pengembalian', 'pengguna', 'laporan'].forEach((name) => {
      document.getElementById(`section-${name}`)?.classList.toggle('hidden', name !== section);
    });

    const meta = SECTION_META[section] || SECTION_META.barang;
    document.getElementById('page-title').textContent = meta.title;
    document.getElementById('page-subtitle').textContent = meta.subtitle;

    if (section === 'barang') loadBarang();
    if (section === 'kategori') loadKategori();
    if (section === 'peminjaman') loadPeminjaman();
    if (section === 'pengembalian') loadPengembalian();
    if (section === 'pengguna') loadUsers();
    if (section === 'laporan') loadLaporan(state.reportType);
  }

  // Dashboard stats
  async function loadStats() {
    try {
      const res = await api('/dashboard');
      const s = res.data?.statistics || {};
      document.getElementById('stat-total-barang').textContent = Number(s.total_barang || 0).toLocaleString('id-ID');
      document.getElementById('stat-stok-tersedia').textContent = Number(s.stok_tersedia || 0).toLocaleString('id-ID');
      document.getElementById('stat-menunggu').textContent = Number(s.menunggu || 0).toLocaleString('id-ID');
      document.getElementById('stat-disetujui').textContent = Number(s.disetujui || 0).toLocaleString('id-ID');
      document.getElementById('stat-denda').textContent = formatRupiah(s.total_denda || 0);
      document.getElementById('stat-pengguna').textContent = Number(s.total_pengguna || 0).toLocaleString('id-ID');

      const pendingBadge = document.getElementById('nav-pending-badge');
      if (pendingBadge) {
        const count = Number(s.menunggu || 0);
        pendingBadge.textContent = count;
        pendingBadge.classList.toggle('hidden', count <= 0);
      }
    } catch (e) {
      showToast(e.message, 'error');
    }
  }

  // Kategori
  async function loadKategori() {
    try {
      const res = await api('/kategori');
      state.categories = res.data || [];
      state.kategoriCache.clear();
      state.categories.forEach((k) => state.kategoriCache.set(Number(k.id_kategori), k));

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

      const tbody = document.getElementById('kategori-tbody');
      if (!tbody) return;
      if (!state.categories.length) {
        tbody.innerHTML = '<tr><td colspan="4" class="px-5 py-8 text-center text-slate-400">Belum ada kategori.</td></tr>';
        return;
      }
      tbody.innerHTML = state.categories.map((k) => `
        <tr class="hover:bg-slate-50/70">
          <td class="px-5 py-3.5 font-semibold text-slate-900">${escapeHtml(k.nama_kategori)}</td>
          <td class="px-4 py-3.5 text-slate-500">${escapeHtml(k.deskripsi || '-')}</td>
          <td class="px-4 py-3.5"><span class="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-700">${Number(k.jumlah_barang || 0)} barang</span></td>
          <td class="px-5 py-3.5 text-right space-x-1.5">
            <button type="button" data-edit-kategori="${k.id_kategori}" class="rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50">Edit</button>
            <button type="button" data-del-kategori="${k.id_kategori}" class="rounded-lg border border-rose-200 px-2.5 py-1 text-xs font-semibold text-rose-600 hover:bg-rose-50">Hapus</button>
          </td>
        </tr>
      `).join('');

      tbody.querySelectorAll('[data-edit-kategori]').forEach((b) => {
        b.addEventListener('click', () => openKategoriModal(state.kategoriCache.get(Number(b.dataset.editKategori))));
      });
      tbody.querySelectorAll('[data-del-kategori]').forEach((b) => {
        b.addEventListener('click', () => {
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
      showToast(e.message, 'error');
    }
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
    try {
      const res = await api(`/barang?${params.toString()}`);
      const items = res.data?.items || [];
      state.barangCache.clear();
      items.forEach((b) => state.barangCache.set(Number(b.id_barang), b));

      if (!items.length) {
        tbody.innerHTML = `
          <tr>
            <td colspan="6" class="px-5 py-12 text-center">
              <p class="font-semibold text-slate-700">Tidak ada barang ditemukan</p>
              <p class="mt-1 text-xs text-slate-400">Ubah filter pencarian atau klik "Tambah Barang" untuk menambahkan inventaris baru.</p>
            </td>
          </tr>`;
        renderPagination('barang-pagination', res.data?.pagination, (p) => { state.barangPage = p; loadBarang(); });
        return;
      }

      tbody.innerHTML = items.map((b) => {
        const barcodeVal = b.barcode || b.kode_barang;
        const stokClass = Number(b.stok) <= 0 ? 'bg-rose-50 text-rose-700 ring-rose-600/20' : Number(b.stok) <= 3 ? 'bg-amber-50 text-amber-700 ring-amber-600/20' : 'bg-slate-100 text-slate-800 ring-slate-500/15';
        return `
          <tr class="transition hover:bg-slate-50/70">
            <td class="px-5 py-3.5">
              <div class="font-bold text-slate-900">${escapeHtml(b.nama_barang)}</div>
              <div class="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-slate-500">
                <span class="font-mono font-semibold text-emerald-700">${escapeHtml(b.kode_barang)}</span>
                ${b.keterangan ? `<span>• ${escapeHtml(b.keterangan)}</span>` : ''}
              </div>
            </td>
            <td class="px-4 py-3.5 text-slate-600">${escapeHtml(b.nama_kategori)}</td>
            <td class="px-4 py-3.5">
              <button type="button" data-open-barcode="${b.id_barang}" title="Klik untuk perbesar &amp; cetak barcode" class="group inline-flex flex-col items-start rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 transition hover:border-emerald-400 hover:shadow-xs">
                <svg data-row-barcode="${escapeHtml(barcodeVal)}" class="h-7 max-w-[130px]"></svg>
                <span class="mt-0.5 font-mono text-[10px] font-semibold text-slate-500 group-hover:text-emerald-700">${escapeHtml(barcodeVal)}</span>
              </button>
            </td>
            <td class="px-4 py-3.5">
              <span class="inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-bold ring-1 ${stokClass}">${Number(b.stok)} unit</span>
            </td>
            <td class="px-4 py-3.5">${badgeKondisi(b.kondisi)}</td>
            <td class="px-5 py-3.5 text-right whitespace-nowrap space-x-1">
              <button type="button" data-open-barcode="${b.id_barang}" class="rounded-lg border border-emerald-200 bg-emerald-50/70 px-2.5 py-1.5 text-xs font-semibold text-emerald-800 hover:bg-emerald-100">Barcode</button>
              <button type="button" data-edit-barang="${b.id_barang}" class="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50">Edit</button>
              <button type="button" data-del-barang="${b.id_barang}" class="rounded-lg border border-rose-200 px-2.5 py-1.5 text-xs font-semibold text-rose-600 hover:bg-rose-50">Hapus</button>
            </td>
          </tr>
        `;
      }).join('');

      // Render SVG barcode di setiap baris
      tbody.querySelectorAll('[data-row-barcode]').forEach((svg) => {
        renderBarcodeSvg(svg, svg.dataset.rowBarcode, { height: 28, width: 1.25, margin: 2, displayValue: false });
      });

      tbody.querySelectorAll('[data-open-barcode]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const item = state.barangCache.get(Number(btn.dataset.openBarcode));
          if (item) openBarcodeLabelModal(item);
        });
      });
      tbody.querySelectorAll('[data-edit-barang]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const item = state.barangCache.get(Number(btn.dataset.editBarang));
          if (item) openBarangModal(item);
        });
      });
      tbody.querySelectorAll('[data-del-barang]').forEach((btn) => {
        btn.addEventListener('click', () => {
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

  async function lookupBarcode(code) {
    const trimmed = code.trim();
    if (!trimmed) return;
    try {
      const res = await api(`/barcode/${encodeURIComponent(trimmed)}`);
      if (res.data) {
        openBarcodeLabelModal(res.data);
        showToast(`Barcode ditemukan: ${res.data.nama_barang}`);
      }
    } catch (e) {
      showToast(e.message, 'error');
    }
  }

  // Peminjaman
  async function loadPeminjaman() {
    const q = document.getElementById('peminjaman-search').value.trim();
    const status = document.getElementById('peminjaman-status').value;
    const params = new URLSearchParams({ page: String(state.peminjamanPage) });
    if (q) params.set('q', q);
    if (status) params.set('status', status);

    const tbody = document.getElementById('peminjaman-tbody');
    try {
      const res = await api(`/peminjaman?${params.toString()}`);
      const items = res.data?.items || [];
      if (!items.length) {
        tbody.innerHTML = '<tr><td colspan="7" class="px-5 py-10 text-center text-slate-400">Tidak ada data peminjaman.</td></tr>';
        renderPagination('peminjaman-pagination', res.data?.pagination, (p) => { state.peminjamanPage = p; loadPeminjaman(); });
        return;
      }

      tbody.innerHTML = items.map((p) => {
        let actions = '';
        if (p.status === 'menunggu') {
          actions = `
            <button type="button" data-approve-pinjam="${p.id_peminjaman}" class="rounded-lg bg-emerald-700 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-800">Setujui</button>
            <button type="button" data-reject-pinjam="${p.id_peminjaman}" class="rounded-lg border border-rose-200 px-2.5 py-1.5 text-xs font-semibold text-rose-600 hover:bg-rose-50">Tolak</button>
          `;
        } else if (p.status === 'disetujui') {
          actions = `<button type="button" data-return-pinjam="${p.id_peminjaman}" data-return-label="${escapeHtml(p.nama_barang)} (${escapeHtml(p.nama_peminjam)})" class="rounded-lg border border-emerald-300 bg-emerald-50 px-2.5 py-1.5 text-xs font-semibold text-emerald-800 hover:bg-emerald-100">Proses Kembali</button>`;
        } else {
          actions = `<span class="text-xs text-slate-400">${p.denda ? formatRupiah(p.denda) : '-'}</span>`;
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
            <td class="px-5 py-3.5 text-right space-x-1">${actions}</td>
          </tr>
        `;
      }).join('');

      tbody.querySelectorAll('[data-approve-pinjam]').forEach((b) => {
        b.addEventListener('click', async () => {
          try {
            await api(`/peminjaman/${b.dataset.approvePinjam}/setujui`, { method: 'POST' });
            showToast('Peminjaman berhasil disetujui');
            loadPeminjaman();
            loadStats();
          } catch (e) { showToast(e.message, 'error'); }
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
          document.getElementById('kembali-id').value = b.dataset.returnPinjam;
          document.getElementById('kembali-info').textContent = b.dataset.returnLabel || '';
          document.getElementById('kembali-tgl').value = todayIso();
          document.getElementById('kembali-kondisi').value = 'baik';
          document.getElementById('kembali-catatan').value = '';
          openModal('modal-pengembalian');
        });
      });

      renderPagination('peminjaman-pagination', res.data?.pagination, (p) => { state.peminjamanPage = p; loadPeminjaman(); });
    } catch (e) {
      tbody.innerHTML = `<tr><td colspan="7" class="px-5 py-8 text-center text-rose-600">${escapeHtml(e.message)}</td></tr>`;
    }
  }

  // Pengembalian
  async function loadPengembalian() {
    const tbody = document.getElementById('pengembalian-tbody');
    try {
      const res = await api('/pengembalian');
      const items = res.data?.items || [];
      if (!items.length) {
        tbody.innerHTML = '<tr><td colspan="7" class="px-5 py-10 text-center text-slate-400">Belum ada riwayat pengembalian.</td></tr>';
        return;
      }
      tbody.innerHTML = items.map((r) => `
        <tr class="hover:bg-slate-50/70">
          <td class="px-5 py-3.5 font-mono text-xs text-slate-500">#${r.id_pengembalian}</td>
          <td class="px-4 py-3.5 font-semibold text-slate-900">${escapeHtml(r.nama_peminjam)}</td>
          <td class="px-4 py-3.5 text-slate-700">${escapeHtml(r.nama_barang)} (${Number(r.jumlah)})</td>
          <td class="px-4 py-3.5 text-xs text-slate-600">${escapeHtml(r.tgl_kembali)}</td>
          <td class="px-4 py-3.5">${badgeKondisi(r.kondisi_kembali)}</td>
          <td class="px-4 py-3.5 text-xs">
            <span class="font-semibold ${Number(r.denda) > 0 ? 'text-rose-600' : 'text-slate-600'}">${formatRupiah(r.denda)}</span>
            <span class="text-slate-400">(${Number(r.hari_terlambat || 0)} hari)</span>
          </td>
          <td class="px-5 py-3.5 text-xs text-slate-600">${escapeHtml(r.nama_petugas)}</td>
        </tr>
      `).join('');
    } catch (e) {
      tbody.innerHTML = `<tr><td colspan="7" class="px-5 py-8 text-center text-rose-600">${escapeHtml(e.message)}</td></tr>`;
    }
  }

  // Users
  async function loadUsers() {
    const tbody = document.getElementById('users-tbody');
    const params = new URLSearchParams();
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
        tbody.innerHTML = '<tr><td colspan="6" class="px-5 py-8 text-center text-slate-400">Tidak ada pengguna ditemukan.</td></tr>';
        return;
      }

      tbody.innerHTML = items.map((u) => `
        <tr class="hover:bg-slate-50/70">
          <td class="px-5 py-3.5 font-semibold text-slate-900">${escapeHtml(u.nama_lengkap)}</td>
          <td class="px-4 py-3.5 font-mono text-xs text-slate-600">${escapeHtml(u.username)}</td>
          <td class="px-4 py-3.5"><span class="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold capitalize text-slate-700">${escapeHtml(u.role)}</span></td>
          <td class="px-4 py-3.5 text-xs text-slate-600">${escapeHtml(u.no_telp || '-')}</td>
          <td class="px-4 py-3.5">
            <span class="rounded-full px-2.5 py-0.5 text-xs font-semibold ${u.status === 'aktif' ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'}">${escapeHtml(u.status)}</span>
          </td>
          <td class="px-5 py-3.5 text-right space-x-1">
            <button type="button" data-edit-user="${u.id_user}" class="rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50">Edit</button>
            ${Number(u.id_user) !== Number(currentUser.id_user)
              ? `<button type="button" data-del-user="${u.id_user}" class="rounded-lg border border-rose-200 px-2.5 py-1 text-xs font-semibold text-rose-600 hover:bg-rose-50">Hapus</button>`
              : ''}
          </td>
        </tr>
      `).join('');

      tbody.querySelectorAll('[data-edit-user]').forEach((b) => {
        b.addEventListener('click', () => openUserModal(state.userCache.get(Number(b.dataset.editUser))));
      });
      tbody.querySelectorAll('[data-del-user]').forEach((b) => {
        b.addEventListener('click', () => {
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
    } catch (e) {
      tbody.innerHTML = `<tr><td colspan="6" class="px-5 py-8 text-center text-rose-600">${escapeHtml(e.message)}</td></tr>`;
    }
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
  async function loadLaporan(type) {
    state.reportType = type;
    document.querySelectorAll('[data-report-tab]').forEach((btn) => {
      const active = btn.dataset.reportTab === type;
      btn.className = `report-tab-btn rounded-xl px-3.5 py-2 text-xs font-semibold ${
        active ? 'bg-emerald-700 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
      }`;
    });

    const container = document.getElementById('laporan-container');
    container.innerHTML = '<p class="p-6 text-center text-sm text-slate-400">Memuat laporan...</p>';
    const params = new URLSearchParams();
    const q = document.getElementById('report-search')?.value.trim() || '';
    const start = document.getElementById('report-start')?.value || '';
    const end = document.getElementById('report-end')?.value || '';
    const status = document.getElementById('report-status')?.value || '';
    if (q) params.set('q', q);
    if (start) params.set('start_date', start);
    if (end) params.set('end_date', end);
    if (status && type === 'peminjaman') params.set('status', status);

    try {
      const res = await api(`/laporan/${type}?${params.toString()}`);
      const rows = res.data?.items || [];
      if (!rows.length) {
        container.innerHTML = '<p class="p-8 text-center text-sm text-slate-400">Belum ada data pada laporan ini.</p>';
        return;
      }
      const cols = Object.keys(rows[0]);
      container.innerHTML = `
        <table class="w-full text-left text-xs sm:text-sm">
          <thead class="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            <tr>${cols.map((c) => `<th class="px-4 py-3">${escapeHtml(c.replaceAll('_', ' '))}</th>`).join('')}</tr>
          </thead>
          <tbody class="divide-y divide-slate-100">
            ${rows.map((r) => `<tr class="hover:bg-slate-50/70">${cols.map((c) => `<td class="px-4 py-3 text-slate-700">${escapeHtml(r[c] ?? '-')}</td>`).join('')}</tr>`).join('')}
          </tbody>
        </table>
      `;
    } catch (e) {
      container.innerHTML = `<p class="p-6 text-center text-sm text-rose-600">${escapeHtml(e.message)}</p>`;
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

    // Quick Barcode Scanner
    document.getElementById('quick-scan-form')?.addEventListener('submit', (e) => {
      e.preventDefault();
      lookupBarcode(document.getElementById('quick-scan-input').value);
    });
    document.getElementById('btn-scan-mobile')?.addEventListener('click', () => {
      const code = prompt('Masukkan kode atau barcode barang:');
      if (code) lookupBarcode(code);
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

    // Submit Tolak Peminjaman
    document.getElementById('form-tolak')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const id = document.getElementById('tolak-id').value;
      const catatan = document.getElementById('tolak-catatan').value.trim();
      try {
        await api(`/peminjaman/${id}/tolak`, { method: 'POST', body: { catatan } });
        closeModal('modal-tolak');
        showToast('Peminjaman ditolak');
        loadPeminjaman();
        loadStats();
      } catch (err) { showToast(err.message, 'error'); }
    });

    // Submit Pengembalian
    document.getElementById('form-pengembalian')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const payload = {
        id_peminjaman: Number(document.getElementById('kembali-id').value),
        tgl_kembali: document.getElementById('kembali-tgl').value,
        kondisi_kembali: document.getElementById('kembali-kondisi').value,
        catatan: document.getElementById('kembali-catatan').value.trim() || null,
      };
      try {
        const res = await api('/pengembalian', { method: 'POST', body: payload });
        closeModal('modal-pengembalian');
        const denda = res.data?.denda ? ` (Denda: ${formatRupiah(res.data.denda)})` : '';
        showToast(`Pengembalian berhasil diproses${denda}`);
        loadPeminjaman();
        loadStats();
      } catch (err) { showToast(err.message, 'error'); }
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
      btn.addEventListener('click', () => loadLaporan(btn.dataset.reportTab));
    });
    let rTimer = null;
    document.getElementById('report-search')?.addEventListener('input', () => {
      clearTimeout(rTimer);
      rTimer = setTimeout(() => loadLaporan(state.reportType), 250);
    });
    document.getElementById('report-start')?.addEventListener('change', () => loadLaporan(state.reportType));
    document.getElementById('report-end')?.addEventListener('change', () => loadLaporan(state.reportType));
    document.getElementById('report-status')?.addEventListener('change', () => loadLaporan(state.reportType));
    document.getElementById('btn-print-report')?.addEventListener('click', () => {
      document.body.classList.add('print-report');
      const clearPrintMode = () => document.body.classList.remove('print-report');
      window.addEventListener('afterprint', clearPrintMode, { once: true });
      window.print();
    });

    // Users search & filters
    let uTimer = null;
    document.getElementById('users-search')?.addEventListener('input', () => {
      clearTimeout(uTimer);
      uTimer = setTimeout(() => loadUsers(), 250);
    });
    document.getElementById('users-filter-role')?.addEventListener('change', () => loadUsers());
    document.getElementById('users-filter-status')?.addEventListener('change', () => loadUsers());
  }

  // Bootstrap halaman
  (async () => {
    initShell();
    bindEvents();
    await loadKategori();
    loadStats();
    switchSection('barang');
  })();
})();
