(() => {
  const token = localStorage.getItem('api_token');
  let user = JSON.parse(localStorage.getItem('current_user') || 'null');
  if (!token || !user) {
    window.location.replace('login.html');
    return;
  }
  if (user.role === 'admin') {
    window.location.replace('admin.html');
    return;
  }

  const isPetugas = user.role === 'petugas';
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fmtRp = (n) => 'Rp' + Number(n || 0).toLocaleString('id-ID');
  const todayIso = () => new Date().toISOString().slice(0, 10);

  function toast(msg, type = 'success') {
    const c = document.getElementById('toast-container');
    const d = document.createElement('div');
    d.className = `pointer-events-auto rounded-xl border px-4 py-3 text-sm font-medium shadow-lg ${
      type === 'error' ? 'border-rose-200 bg-rose-50 text-rose-800' : 'border-emerald-200 bg-white text-slate-800'
    }`;
    d.textContent = msg;
    c.appendChild(d);
    setTimeout(() => d.remove(), 3200);
  }

  function openModal(id) {
    const m = document.getElementById(id);
    if (m) { m.classList.remove('hidden'); m.classList.add('flex'); }
  }
  function closeModal(id) {
    const m = document.getElementById(id);
    if (m) { m.classList.add('hidden'); m.classList.remove('flex'); }
  }

  document.querySelectorAll('[data-close]').forEach((b) => b.addEventListener('click', () => closeModal(b.dataset.close)));
  document.getElementById('role-badge').textContent = user.role;
  document.getElementById('welcome').textContent = `Halo, ${user.nama_lengkap || user.username}`;
  document.getElementById('logout').addEventListener('click', async () => {
    try { await api('/logout', { method: 'POST' }); } catch {}
    localStorage.removeItem('api_token');
    localStorage.removeItem('current_user');
    window.location.replace('login.html');
  });

  // Render tabs sesuai role
  const tabs = isPetugas
    ? [
        { id: 'ringkasan', label: 'Ringkasan' },
        { id: 'barang', label: 'Barang' },
        { id: 'transaksi', label: 'Persetujuan & Kembali' },
        { id: 'laporan', label: 'Laporan' },
        { id: 'profil', label: 'Profil' },
      ]
    : [
        { id: 'ringkasan', label: 'Ringkasan' },
        { id: 'barang', label: 'Katalog Barang' },
        { id: 'transaksi', label: 'Riwayat Saya' },
        { id: 'profil', label: 'Profil' },
      ];

  const nav = document.getElementById('role-tabs');
  nav.innerHTML = tabs.map((t) => `<button type="button" data-tab="${t.id}" class="tab-btn rounded-xl px-3 py-2 text-xs font-semibold transition">${t.label}</button>`).join('');

  if (isPetugas) {
    document.getElementById('btn-petugas-add-barang').classList.remove('hidden');
  }

  function switchTab(id) {
    document.querySelectorAll('.tab-btn').forEach((b) => {
      const act = b.dataset.tab === id;
      b.className = `tab-btn rounded-xl px-3 py-2 text-xs font-semibold transition ${act ? 'bg-emerald-700 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'}`;
    });
    ['ringkasan', 'barang', 'transaksi', 'laporan', 'profil'].forEach((sec) => {
      document.getElementById(`tab-${sec}`)?.classList.toggle('hidden', sec !== id);
    });
    if (id === 'ringkasan') loadDashboard();
    if (id === 'barang') loadBarang();
    if (id === 'transaksi') loadTransaksi();
    if (id === 'laporan' && isPetugas) loadLaporan('peminjaman');
    if (id === 'profil') fillProfile();
  }

  nav.querySelectorAll('.tab-btn').forEach((b) => b.addEventListener('click', () => switchTab(b.dataset.tab)));

  async function loadDashboard() {
    try {
      const res = await api('/dashboard');
      const s = res.data.statistics || {};
      const cards = isPetugas
        ? [
            ['Total Barang', s.total_barang],
            ['Stok Tersedia', s.stok_tersedia],
            ['Menunggu Persetujuan', s.menunggu],
            ['Sedang Dipinjam', s.disetujui],
          ]
        : [
            ['Pinjam Aktif (Maks 3)', `${s.pinjam_aktif ?? 0} / ${s.maks_pinjam_aktif ?? 3}`],
            ['Menunggu', s.menunggu ?? 0],
            ['Disetujui', s.disetujui ?? 0],
            ['Total Denda', fmtRp(s.total_denda ?? 0)],
          ];

      document.getElementById('stats').innerHTML = cards.map(([k, v]) => `
        <article class="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs">
          <p class="text-xs font-semibold uppercase tracking-wider text-slate-400">${esc(k)}</p>
          <p class="mt-2 text-2xl font-extrabold text-slate-900">${esc(v)}</p>
        </article>
      `).join('');

      const rows = res.data.recent_peminjaman || [];
      document.getElementById('recent').innerHTML = rows.length
        ? `<table class="w-full text-left text-sm"><thead><tr class="border-b text-xs uppercase text-slate-400"><th class="p-2">ID</th><th class="p-2">Peminjam</th><th class="p-2">Barang</th><th class="p-2">Tgl Pinjam</th><th class="p-2">Status</th></tr></thead><tbody>${rows.map((x) => `<tr class="border-b"><td class="p-2 font-mono text-xs">#${x.id_peminjaman}</td><td class="p-2">${esc(x.nama_lengkap)}</td><td class="p-2 font-medium">${esc(x.nama_barang)}</td><td class="p-2 text-xs text-slate-500">${esc(x.tgl_pinjam)}</td><td class="p-2 capitalize font-semibold">${esc(x.status)}</td></tr>`).join('')}</tbody></table>`
        : '<p class="text-sm text-slate-400">Belum ada transaksi peminjaman.</p>';
    } catch (e) {
      document.getElementById('recent').textContent = e.message;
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

  async function loadBarang() {
    const p = new URLSearchParams();
    const q = document.getElementById('brg-search').value.trim();
    const k = document.getElementById('brg-kategori').value;
    const kon = document.getElementById('brg-kondisi').value;
    if (q) p.set('search', q);
    if (k) p.set('id_kategori', k);
    if (kon) p.set('kondisi', kon);

    const wrap = document.getElementById('brg-list');
    try {
      const res = await api(`/barang?${p.toString()}`);
      const items = res.data?.items || [];
      if (!items.length) {
        wrap.innerHTML = '<p class="p-8 text-center text-sm text-slate-400">Tidak ada barang ditemukan.</p>';
        return;
      }
      wrap.innerHTML = `
        <table class="w-full text-left text-sm">
          <thead class="border-b bg-slate-50 text-xs font-semibold uppercase text-slate-500">
            <tr><th class="px-4 py-3">Kode / Barcode</th><th class="px-4 py-3">Nama Barang</th><th class="px-4 py-3">Kategori</th><th class="px-4 py-3">Stok</th><th class="px-4 py-3">Kondisi</th>${!isPetugas ? '<th class="px-4 py-3 text-right">Aksi</th>' : ''}</tr>
          </thead>
          <tbody class="divide-y divide-slate-100">
            ${items.map((b) => `
              <tr>
                <td class="px-4 py-3 font-mono text-xs">${esc(b.kode_barang)}<div class="text-[11px] text-slate-400">${esc(b.barcode || '')}</div></td>
                <td class="px-4 py-3 font-semibold text-slate-900">${esc(b.nama_barang)}</td>
                <td class="px-4 py-3 text-slate-600">${esc(b.nama_kategori)}</td>
                <td class="px-4 py-3 font-bold">${Number(b.stok)}</td>
                <td class="px-4 py-3 capitalize">${esc(b.kondisi)}</td>
                ${!isPetugas ? `<td class="px-4 py-3 text-right"><button type="button" data-pinjam="${b.id_barang}" data-nama="${esc(b.nama_barang)}" data-stok="${b.stok}" ${Number(b.stok) < 1 ? 'disabled' : ''} class="rounded-lg bg-emerald-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-800 disabled:opacity-40">Pinjam</button></td>` : ''}
              </tr>
            `).join('')}
          </tbody>
        </table>
      `;
      wrap.querySelectorAll('[data-pinjam]').forEach((btn) => {
        btn.addEventListener('click', () => {
          document.getElementById('pinjam-id-barang').value = btn.dataset.pinjam;
          document.getElementById('pinjam-barang-info').textContent = `${btn.dataset.nama} (Stok tersedia: ${btn.dataset.stok})`;
          document.getElementById('pinjam-jumlah').max = btn.dataset.stok;
          document.getElementById('pinjam-jumlah').value = 1;
          document.getElementById('pinjam-tgl').value = todayIso();
          const tomorrow = new Date(Date.now() + 86400000 * 2).toISOString().slice(0, 10);
          document.getElementById('pinjam-kembali').value = tomorrow;
          document.getElementById('pinjam-catatan').value = '';
          openModal('modal-pinjam');
        });
      });
    } catch (e) {
      wrap.innerHTML = `<p class="p-6 text-center text-sm text-rose-600">${esc(e.message)}</p>`;
    }
  }

  async function loadTransaksi() {
    const p = new URLSearchParams();
    const q = document.getElementById('trx-search').value.trim();
    const st = document.getElementById('trx-status').value;
    if (q) p.set('q', q);
    if (st) p.set('status', st);

    const wrap = document.getElementById('trx-list');
    try {
      const res = await api(`/peminjaman?${p.toString()}`);
      const items = res.data?.items || [];
      if (!items.length) {
        wrap.innerHTML = '<p class="p-8 text-center text-sm text-slate-400">Belum ada data peminjaman.</p>';
        return;
      }
      wrap.innerHTML = `
        <table class="w-full text-left text-sm">
          <thead class="border-b bg-slate-50 text-xs font-semibold uppercase text-slate-500">
            <tr><th class="px-4 py-3">ID</th><th class="px-4 py-3">Peminjam</th><th class="px-4 py-3">Barang</th><th class="px-4 py-3">Jml</th><th class="px-4 py-3">Tanggal</th><th class="px-4 py-3">Status / Denda</th>${isPetugas ? '<th class="px-4 py-3 text-right">Aksi</th>' : ''}</tr>
          </thead>
          <tbody class="divide-y divide-slate-100">
            ${items.map((x) => {
              let act = '';
              if (isPetugas) {
                if (x.status === 'menunggu') {
                  act = `<button type="button" data-acc="${x.id_peminjaman}" class="rounded-lg bg-emerald-700 px-2.5 py-1 text-xs font-semibold text-white">Setujui</button>
                         <button type="button" data-rej="${x.id_peminjaman}" class="rounded-lg border border-rose-200 px-2.5 py-1 text-xs font-semibold text-rose-600">Tolak</button>`;
                } else if (x.status === 'disetujui') {
                  act = `<button type="button" data-ret="${x.id_peminjaman}" data-retinfo="${esc(x.nama_barang)} (${esc(x.nama_peminjam)})" class="rounded-lg border border-emerald-300 bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-800">Kembali</button>`;
                } else {
                  act = '-';
                }
              }
              return `
                <tr>
                  <td class="px-4 py-3 font-mono text-xs">#${x.id_peminjaman}</td>
                  <td class="px-4 py-3">${esc(x.nama_peminjam)}</td>
                  <td class="px-4 py-3 font-semibold">${esc(x.nama_barang)}</td>
                  <td class="px-4 py-3">${Number(x.jumlah)}</td>
                  <td class="px-4 py-3 text-xs text-slate-500">${esc(x.tgl_pinjam)} s/d ${esc(x.tgl_kembali_rencana)}</td>
                  <td class="px-4 py-3 text-xs">
                    <span class="font-semibold capitalize">${esc(x.status)}</span>
                    ${x.denda ? `<div class="text-rose-600">Denda: ${fmtRp(x.denda)}</div>` : ''}
                    ${x.catatan ? `<div class="text-slate-400">${esc(x.catatan)}</div>` : ''}
                  </td>
                  ${isPetugas ? `<td class="px-4 py-3 text-right space-x-1">${act}</td>` : ''}
                </tr>
              `;
            }).join('')}
          </tbody>
        </table>
      `;
      if (isPetugas) {
        wrap.querySelectorAll('[data-acc]').forEach((b) => b.addEventListener('click', async () => {
          try { await api(`/peminjaman/${b.dataset.acc}/setujui`, { method: 'POST' }); toast('Peminjaman disetujui'); loadTransaksi(); loadDashboard(); }
          catch (e) { toast(e.message, 'error'); }
        }));
        wrap.querySelectorAll('[data-rej]').forEach((b) => b.addEventListener('click', async () => {
          const catatan = prompt('Masukkan alasan penolakan:');
          if (!catatan) return;
          try { await api(`/peminjaman/${b.dataset.rej}/tolak`, { method: 'POST', body: { catatan } }); toast('Peminjaman ditolak'); loadTransaksi(); loadDashboard(); }
          catch (e) { toast(e.message, 'error'); }
        }));
        wrap.querySelectorAll('[data-ret]').forEach((b) => b.addEventListener('click', () => {
          document.getElementById('pk-id').value = b.dataset.ret;
          document.getElementById('pk-info').textContent = b.dataset.retinfo || '';
          document.getElementById('pk-tgl').value = todayIso();
          document.getElementById('pk-catatan').value = '';
          openModal('modal-petugas-kembali');
        }));
      }
    } catch (e) {
      wrap.innerHTML = `<p class="p-6 text-center text-sm text-rose-600">${esc(e.message)}</p>`;
    }
  }

  async function loadLaporan(type) {
    document.querySelectorAll('.rep-btn').forEach((b) => {
      const act = b.dataset.rep === type;
      b.className = `rep-btn rounded-xl px-3.5 py-2 text-xs font-semibold ${act ? 'bg-emerald-700 text-white' : 'bg-slate-100 text-slate-700'}`;
    });
    const el = document.getElementById('rep-list');
    try {
      const res = await api(`/laporan/${type}`);
      const rows = res.data?.items || [];
      if (!rows.length) { el.innerHTML = '<p class="p-6 text-center text-sm text-slate-400">Tidak ada data.</p>'; return; }
      const cols = Object.keys(rows[0]);
      el.innerHTML = `<table class="w-full text-left text-xs"><thead><tr class="border-b bg-slate-50 uppercase text-slate-500">${cols.map((c) => `<th class="p-3">${esc(c.replaceAll('_', ' '))}</th>`).join('')}</tr></thead><tbody class="divide-y">${rows.map((r) => `<tr>${cols.map((c) => `<td class="p-3">${esc(r[c] ?? '-')}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
    } catch (e) { el.innerHTML = `<p class="p-6 text-center text-sm text-rose-600">${esc(e.message)}</p>`; }
  }

  function fillProfile() {
    document.getElementById('prof-username').value = user.username || '';
    document.getElementById('prof-nama').value = user.nama_lengkap || '';
    document.getElementById('prof-telp').value = user.no_telp || '';
    document.getElementById('prof-password').value = '';
  }

  // Events
  document.getElementById('brg-search')?.addEventListener('input', loadBarang);
  document.getElementById('brg-kategori')?.addEventListener('change', loadBarang);
  document.getElementById('brg-kondisi')?.addEventListener('change', loadBarang);
  document.getElementById('trx-search')?.addEventListener('input', loadTransaksi);
  document.getElementById('trx-status')?.addEventListener('change', loadTransaksi);
  document.getElementById('btn-trx-refresh')?.addEventListener('click', loadTransaksi);
  document.querySelectorAll('.rep-btn').forEach((b) => b.addEventListener('click', () => loadLaporan(b.dataset.rep)));
  document.getElementById('btn-petugas-add-barang')?.addEventListener('click', () => openModal('modal-petugas-barang'));

  document.getElementById('form-pinjam')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      await api('/peminjaman', {
        method: 'POST',
        body: {
          id_barang: Number(document.getElementById('pinjam-id-barang').value),
          jumlah: Number(document.getElementById('pinjam-jumlah').value),
          tgl_pinjam: document.getElementById('pinjam-tgl').value,
          tgl_kembali_rencana: document.getElementById('pinjam-kembali').value,
          catatan: document.getElementById('pinjam-catatan').value.trim() || null,
        },
      });
      closeModal('modal-pinjam');
      toast('Pengajuan peminjaman berhasil dikirim');
      switchTab('transaksi');
    } catch (err) { toast(err.message, 'error'); }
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
      document.getElementById('welcome').textContent = `Halo, ${user.nama_lengkap || user.username}`;
      toast('Profil berhasil diperbarui');
      fillProfile();
    } catch (err) { toast(err.message, 'error'); }
  });

  loadKategoriSelects();
  switchTab('ringkasan');
})();
