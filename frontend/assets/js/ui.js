// Modul Komponen UI Bersama — Sistem Informasi Peminjaman Alat dan Barang
window.UI = (() => {
  function escapeHtml(value) {
    return String(value ?? '').replace(/[&<>"']/g, (c) => ({
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;',
    }[c]));
  }

  function formatRupiah(num) {
    return 'Rp' + Number(num || 0).toLocaleString('id-ID');
  }

  function todayIso() {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }

  function showToast(message, type = 'success', containerId = 'toast-container') {
    const container = document.getElementById(containerId);
    if (!container) return;
    const toast = document.createElement('div');
    const isErr = type === 'error';
    const isWarn = type === 'warning';
    const style = isErr
      ? 'border-red-200 bg-red-50 text-red-800'
      : isWarn
        ? 'border-amber-200 bg-amber-50 text-amber-800'
        : 'border-emerald-200 bg-white text-slate-800';
    const icon = isErr
      ? '<svg class="mt-0.5 h-5 w-5 shrink-0 text-red-600" viewBox="0 0 20 20" fill="currentColor"><path fill-rule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.28 7.22a.75.75 0 00-1.06 1.06L8.94 10l-1.72 1.72a.75.75 0 101.06 1.06L10 11.06l1.72 1.72a.75.75 0 101.06-1.06L11.06 10l1.72-1.72a.75.75 0 00-1.06-1.06L10 8.94 8.28 7.22z" clip-rule="evenodd"/></svg>'
      : isWarn
        ? '<svg class="mt-0.5 h-5 w-5 shrink-0 text-amber-600" viewBox="0 0 20 20" fill="currentColor"><path fill-rule="evenodd" d="M8.485 2.495c.673-1.167 2.357-1.167 3.03 0l6.28 10.875c.673 1.167-.17 2.625-1.516 2.625H3.72c-1.347 0-2.189-1.458-1.515-2.625L8.485 2.495zM10 5a.75.75 0 01.75.75v3.5a.75.75 0 01-1.5 0v-3.5A.75.75 0 0110 5zm0 9a1 1 0 100-2 1 1 0 000 2z" clip-rule="evenodd"/></svg>'
        : '<svg class="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" viewBox="0 0 20 20" fill="currentColor"><path fill-rule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.857-9.809a.75.75 0 00-1.214-.882l-3.483 4.79-1.88-1.88a.75.75 0 10-1.06 1.061l2.5 2.5a.75.75 0 001.137-.089l4-5.5z" clip-rule="evenodd"/></svg>';

    toast.className = `pointer-events-auto flex items-start gap-2.5 rounded-2xl border px-4 py-3 text-sm font-medium shadow-lg transition-all duration-200 ${style}`;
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

  function badgeKondisi(kondisi) {
    if (kondisi === 'baik') {
      return '<span class="ds-badge ds-badge-success">Baik</span>';
    }
    if (kondisi === 'rusak ringan') {
      return '<span class="ds-badge ds-badge-warning">Rusak Ringan</span>';
    }
    return '<span class="ds-badge ds-badge-danger">Rusak Berat</span>';
  }

  function badgeStatusPinjam(status) {
    const map = {
      menunggu: 'ds-badge-warning',
      disetujui: 'ds-badge-info',
      ditolak: 'ds-badge-danger',
      dikembalikan: 'ds-badge-success',
    };
    const cls = map[status] || 'ds-badge-neutral';
    return `<span class="ds-badge capitalize ${cls}">${escapeHtml(status)}</span>`;
  }

  function estimateReturnFine(tglRencana, tglKembali, jumlah) {
    if (!tglRencana || !tglKembali) return { lateDays: 0, fine: 0 };
    const d1 = new Date(`${tglRencana}T00:00:00`);
    const d2 = new Date(`${tglKembali}T00:00:00`);
    if (Number.isNaN(d1.getTime()) || Number.isNaN(d2.getTime())) return { lateDays: 0, fine: 0 };
    const diff = Math.floor((d2.getTime() - d1.getTime()) / 86400000);
    const lateDays = Math.max(0, diff);
    return { lateDays, fine: lateDays * Math.max(1, Number(jumlah || 1)) * 2000 };
  }

  function renderSkeletonRows(colspan, rows = 4) {
    return Array.from({ length: rows }, () => `
      <tr>
        <td colspan="${colspan}" class="px-5 py-3.5">
          <div class="ds-skeleton h-4 w-full"></div>
        </td>
      </tr>
    `).join('');
  }

  function renderEmptyState(colspan, title, subtitle = '') {
    return `
      <tr>
        <td colspan="${colspan}" class="px-5 py-12 text-center">
          <p class="text-sm font-semibold text-slate-700">${escapeHtml(title)}</p>
          ${subtitle ? `<p class="mt-1 text-xs text-slate-500">${escapeHtml(subtitle)}</p>` : ''}
        </td>
      </tr>
    `;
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
        <button type="button" data-pg-prev class="ds-btn ds-btn-secondary ds-btn-sm" ${page <= 1 ? 'disabled' : ''}>Sebelumnya</button>
        <span class="px-2 font-semibold text-slate-700">Hal ${page} / ${totalPages}</span>
        <button type="button" data-pg-next class="ds-btn ds-btn-secondary ds-btn-sm" ${page >= totalPages ? 'disabled' : ''}>Berikutnya</button>
      </div>
    `;
    container.querySelector('[data-pg-prev]')?.addEventListener('click', () => onPage(page - 1));
    container.querySelector('[data-pg-next]')?.addEventListener('click', () => onPage(page + 1));
  }

  function formatReportCell(col, val) {
    if (val === null || val === undefined || val === '') return '<span class="text-slate-400">-</span>';
    if (col === 'status') return badgeStatusPinjam(val);
    if (col === 'kondisi' || col === 'kondisi_kembali') return badgeKondisi(val);
    if (col === 'denda' || col === 'estimasi_denda') {
      const n = Number(val || 0);
      return `<span class="font-semibold ${n > 0 ? 'text-red-600' : 'text-slate-600'}">${formatRupiah(n)}</span>`;
    }
    if (col === 'hari_terlambat') {
      const d = Number(val || 0);
      return d > 0 ? `<span class="font-semibold text-red-600">${d} hari</span>` : '0 hari';
    }
    if (col.startsWith('id_')) return `<span class="font-mono text-xs text-slate-500">#${escapeHtml(val)}</span>`;
    if (col === 'kode_barang' || col === 'barcode') return `<span class="font-mono text-xs font-semibold text-slate-700">${escapeHtml(val)}</span>`;
    return escapeHtml(val);
  }

  function renderReportTable(rows) {
    if (!rows || !rows.length) {
      return '<div class="px-5 py-12 text-center"><p class="text-sm font-semibold text-slate-700">Tidak ada data laporan</p><p class="mt-1 text-xs text-slate-400">Coba ubah rentang tanggal, status, peminjam, atau kata kunci pencarian.</p></div>';
    }
    const cols = Object.keys(rows[0]);
    return `
      <table class="w-full text-left text-xs sm:text-sm">
        <thead class="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
          <tr>${cols.map((c) => `<th class="px-4 py-3 whitespace-nowrap">${escapeHtml(c.replaceAll('_', ' '))}</th>`).join('')}</tr>
        </thead>
        <tbody class="divide-y divide-slate-100">
          ${rows.map((r) => `<tr class="hover:bg-slate-50/70">${cols.map((c) => `<td class="px-4 py-3 text-slate-700">${formatReportCell(c, r[c])}</td>`).join('')}</tr>`).join('')}
        </tbody>
      </table>
    `;
  }

  function renderReportSummary(summary) {
    if (!summary || typeof summary !== 'object') return '';
    const LABELS = {
      total_transaksi: ['Total Transaksi', (v) => Number(v).toLocaleString('id-ID')],
      total_unit: ['Total Unit', (v) => `${Number(v).toLocaleString('id-ID')} unit`],
      total_denda: ['Total Denda', (v) => formatRupiah(v)],
      total_pengembalian: ['Total Pengembalian', (v) => Number(v).toLocaleString('id-ID')],
      total_terlambat: ['Terlambat', (v) => `${Number(v).toLocaleString('id-ID')} transaksi`],
      total_jenis: ['Jenis Barang', (v) => Number(v).toLocaleString('id-ID')],
      total_tersedia: ['Stok Tersedia', (v) => `${Number(v).toLocaleString('id-ID')} unit`],
      total_dipinjam: ['Sedang Dipinjam', (v) => `${Number(v).toLocaleString('id-ID')} unit`],
      total_aset: ['Total Aset', (v) => `${Number(v).toLocaleString('id-ID')} unit`],
      total_estimasi_denda: ['Estimasi Denda', (v) => formatRupiah(v)],
      total_transaksi_denda: ['Transaksi Berdenda', (v) => Number(v).toLocaleString('id-ID')],
      total_log: ['Total Log Aktivitas', (v) => Number(v).toLocaleString('id-ID')],
    };
    const entries = Object.entries(summary);
    if (!entries.length) return '';
    return entries.map(([k, v]) => {
      const [label, fmt] = LABELS[k] || [k.replaceAll('_', ' '), (x) => String(x)];
      return `
        <div class="rounded-xl border border-slate-200/80 bg-slate-50/70 px-4 py-3">
          <p class="text-[11px] font-semibold uppercase tracking-wider text-slate-400">${escapeHtml(label)}</p>
          <p class="mt-1 text-lg font-extrabold text-slate-900">${escapeHtml(fmt(v))}</p>
        </div>
      `;
    }).join('');
  }

  function exportRowsCsv(rows, filename) {
    if (!rows || !rows.length) {
      showToast('Tidak ada data untuk diekspor.', 'warning');
      return;
    }
    const cols = Object.keys(rows[0]);
    const escCsv = (val) => `"${String(val ?? '').replaceAll('"', '""')}"`;
    const lines = [
      cols.map((c) => escCsv(c.replaceAll('_', ' ').toUpperCase())).join(','),
      ...rows.map((r) => cols.map((c) => escCsv(r[c])).join(',')),
    ];
    const blob = new Blob(['\uFEFF' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  async function openNotaPeminjaman(loanId) {
    if (!loanId || typeof window.api !== 'function') return;

    let modal = document.getElementById('ds-nota-modal');
    if (!modal) {
      modal = document.createElement('div');
      modal.id = 'ds-nota-modal';
      modal.className = 'fixed inset-0 z-50 hidden items-center justify-center bg-slate-900/55 p-4 backdrop-blur-sm';
      modal.innerHTML = `
        <div class="ds-nota-dialog max-h-[92vh] w-full max-w-[360px] overflow-y-auto rounded-3xl bg-white p-4 shadow-2xl">
          <div class="no-print mb-3 flex items-center justify-between border-b border-slate-100 pb-2.5">
            <div>
              <h3 class="text-sm font-bold text-slate-900">Nota Peminjaman (80 mm)</h3>
              <p class="text-[11px] text-slate-500">Format struk thermal simpel</p>
            </div>
            <div class="flex items-center gap-1.5">
              <button id="ds-nota-print-btn" type="button" class="inline-flex items-center gap-1 rounded-lg bg-emerald-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-800">
                <svg class="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M6.72 13.829c-.24.03-.48.062-.72.096m.72-.096a42.415 42.415 0 0110.56 0m-10.56 0L6.34 18m10.94-4.171c.24.03.48.062.72.096m-.72-.096L17.66 18m0 0l.229 2.523a1.125 1.125 0 01-1.12 1.227H7.231c-.662 0-1.18-.568-1.12-1.227L6.34 18m11.318 0h1.091A2.25 2.25 0 0021 15.75V9.456c0-1.081-.768-2.015-1.837-2.175a48.055 48.055 0 00-1.913-.247M6.34 18H5.25A2.25 2.25 0 013 15.75V9.456c0-1.081.768-2.015 1.837-2.175a48.041 48.041 0 011.913-.247m10.5 0a48.536 48.536 0 00-10.5 0m10.5 0V3.375c0-.621-.504-1.125-1.125-1.125h-8.25c-.621 0-1.125.504-1.125 1.125v3.659M18 10.5h.008v.008H18V10.5zm-3 0h.008v.008H15V10.5z"/></svg>
                Cetak
              </button>
              <button id="ds-nota-close-btn" type="button" class="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50">Tutup</button>
            </div>
          </div>
          <div id="ds-nota-sheet" style="width:80mm;max-width:100%;" class="mx-auto rounded-xl border border-dashed border-slate-300 bg-white px-3.5 py-4 font-mono text-[11px] leading-relaxed text-slate-900"></div>
        </div>
      `;
      document.body.appendChild(modal);

      modal.querySelector('#ds-nota-close-btn')?.addEventListener('click', () => closeModal('ds-nota-modal'));
      modal.addEventListener('click', (e) => {
        if (e.target === modal) closeModal('ds-nota-modal');
      });
      modal.querySelector('#ds-nota-print-btn')?.addEventListener('click', () => {
        document.body.classList.add('print-nota');
        const cleanup = () => document.body.classList.remove('print-nota');
        window.addEventListener('afterprint', cleanup, { once: true });
        window.print();
      });
    }

    const sheet = modal.querySelector('#ds-nota-sheet');
    if (sheet) {
      sheet.innerHTML = '<p class="py-10 text-center text-xs text-slate-400">Memuat data nota peminjaman...</p>';
    }
    openModal('ds-nota-modal');

    try {
      const res = await window.api(`/peminjaman/${loanId}`);
      const p = res.data;
      const notaNo = `NP-${String(p.id_peminjaman).padStart(5, '0')}`;
      const printedAt = new Date().toLocaleString('id-ID');

      let lateDays = Number(p.hari_terlambat || 0);
      let fineAmount = Number(p.denda || 0);
      let fineNote = 'Denda resmi tercatat';
      if (p.status === 'disetujui' && !p.tgl_kembali) {
        const est = estimateReturnFine(p.tgl_kembali_rencana, todayIso(), p.jumlah);
        lateDays = est.days;
        fineAmount = est.denda;
        fineNote = lateDays > 0 ? 'Estimasi keterlambatan berjalan' : 'Belum ada keterlambatan';
      } else if (p.status !== 'dikembalikan') {
        fineNote = 'Belum ada denda';
      }

      if (sheet) {
        const statusUpper = String(p.status || '-').toUpperCase();
        sheet.innerHTML = `
          <div class="text-center">
            <p class="text-xs font-bold tracking-wide">PEMINJAMAN ALAT &amp; BARANG</p>
            <p class="text-[10px]">NOTA BUKTI PEMINJAMAN</p>
          </div>

          <div class="my-2.5 border-t border-dashed border-slate-400"></div>

          <div class="space-y-0.5 tabular-nums">
            <div class="flex justify-between gap-2"><span>No. Nota</span><span class="font-bold">${escapeHtml(notaNo)}</span></div>
            <div class="flex justify-between gap-2"><span>Cetak</span><span>${escapeHtml(printedAt)}</span></div>
            <div class="flex justify-between gap-2"><span>Status</span><span class="font-bold">${escapeHtml(statusUpper)}</span></div>
            <div class="flex justify-between gap-2"><span>Peminjam</span><span class="text-right font-bold">${escapeHtml(p.nama_peminjam || '-')}</span></div>
            <div class="flex justify-between gap-2"><span>Petugas</span><span class="text-right">${escapeHtml(p.nama_petugas || '-')}</span></div>
          </div>

          <div class="my-2.5 border-t border-dashed border-slate-400"></div>

          <div class="space-y-1 tabular-nums">
            <p class="font-bold">${escapeHtml(p.nama_barang || '-')}</p>
            <div class="flex justify-between gap-2"><span>Kode / Kat</span><span class="text-right">${escapeHtml(p.kode_barang || '-')} / ${escapeHtml(p.nama_kategori || '-')}</span></div>
            <div class="flex justify-between gap-2"><span>Jumlah</span><span class="font-bold">${Number(p.jumlah || 0)} unit</span></div>
            <div class="flex justify-between gap-2"><span>Tgl Pinjam</span><span>${escapeHtml(p.tgl_pinjam || '-')}</span></div>
            <div class="flex justify-between gap-2"><span>Rencana Kembali</span><span>${escapeHtml(p.tgl_kembali_rencana || '-')}</span></div>
            ${p.tgl_kembali ? `<div class="flex justify-between gap-2"><span>Dikembalikan</span><span>${escapeHtml(p.tgl_kembali)} (${escapeHtml(p.kondisi_kembali || '-')})</span></div>` : ''}
          </div>

          <div class="my-2.5 border-t border-dashed border-slate-400"></div>

          <div class="space-y-0.5 tabular-nums">
            <div class="flex justify-between gap-2"><span>Terlambat</span><span>${lateDays} hari</span></div>
            <div class="flex justify-between gap-2 text-xs font-bold"><span>Total Denda</span><span>${formatRupiah(fineAmount)}</span></div>
            ${p.catatan ? `<p class="pt-1 text-[10px]">Catatan: ${escapeHtml(p.catatan)}</p>` : ''}
          </div>

          <div class="my-3 border-t border-dashed border-slate-400"></div>

          <!-- Barcode Barang / Nota -->
          <div class="text-center">
            <svg id="ds-nota-barcode" class="mx-auto max-w-full"></svg>
          </div>

          <div class="my-3 border-t border-dashed border-slate-400"></div>

          <div class="grid grid-cols-2 gap-3 text-center text-[10px]">
            <div>
              <p>Peminjam</p>
              <div class="h-10"></div>
              <p class="font-bold">(${escapeHtml(p.nama_peminjam || '........')})</p>
            </div>
            <div>
              <p>Petugas</p>
              <div class="h-10"></div>
              <p class="font-bold">(${escapeHtml(p.nama_petugas || '........')})</p>
            </div>
          </div>

          <div class="mt-3 border-t border-dashed border-slate-400 pt-2 text-center text-[10px]">
            <p>Denda keterlambatan Rp2.000/hari/barang</p>
            <p>Simpan nota ini sebagai bukti sah.</p>
          </div>
        `;

        const barcodeVal = String(p.barcode || p.kode_barang || notaNo).trim();
        const svgEl = sheet.querySelector('#ds-nota-barcode');
        if (svgEl && barcodeVal) {
          if (typeof window.JsBarcode === 'function') {
            try {
              window.JsBarcode(svgEl, barcodeVal, {
                format: 'CODE128',
                width: 1.4,
                height: 34,
                displayValue: true,
                fontSize: 10,
                fontOptions: 'bold',
                margin: 2,
                lineColor: '#000000',
                background: '#ffffff',
              });
            } catch {
              svgEl.outerHTML = `<p class="font-mono text-xs font-bold tracking-widest">${escapeHtml(barcodeVal)}</p>`;
            }
          } else {
            svgEl.outerHTML = `<p class="font-mono text-xs font-bold tracking-widest">${escapeHtml(barcodeVal)}</p>`;
          }
        }
      }
    } catch (err) {
      if (sheet) {
        sheet.innerHTML = `<p class="py-8 text-center text-xs font-semibold text-red-600">${escapeHtml(err.message || 'Gagal memuat nota.')}</p>`;
      }
    }
  }

  function exportReportPdf({ title = 'LAPORAN INVENTARIS', period = 'Semua Periode', summary = null, rows = [], filename = 'laporan.pdf', printedBy = 'Petugas Inventaris' } = {}) {
    if (!rows || !rows.length) {
      showToast('Tidak ada data laporan untuk dicetak ke PDF.', 'warning');
      return;
    }
    const jspdfNS = window.jspdf;
    if (!jspdfNS || typeof jspdfNS.jsPDF !== 'function') {
      showToast('Library PDF belum termuat. Pastikan koneksi internet aktif lalu muat ulang.', 'error');
      return;
    }

    const cols = Object.keys(rows[0]);
    const orientation = cols.length >= 8 ? 'landscape' : 'portrait';
    const doc = new jspdfNS.jsPDF({ orientation, unit: 'mm', format: 'a4' });
    const pageW = doc.internal.pageSize.getWidth();
    const pageH = doc.internal.pageSize.getHeight();
    const marginX = 14;

    // 1. Kop Surat Resmi Instansi
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.setTextColor(6, 78, 59);
    doc.text('SISTEM INFORMASI INVENTARIS & SARANA PRASARANA', pageW / 2, 14, { align: 'center' });

    doc.setFontSize(13.5);
    doc.setTextColor(15, 23, 42);
    doc.text('UNIT PENGELOLA PEMINJAMAN ALAT DAN BARANG', pageW / 2, 20.5, { align: 'center' });

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(100, 116, 139);
    doc.text('Dokumen Laporan Resmi Operasional Inventaris • Dicetak Otomatis dari Database Sistem', pageW / 2, 25.5, { align: 'center' });

    // Garis ganda kop surat (tebal + tipis)
    doc.setDrawColor(6, 78, 59);
    doc.setLineWidth(0.9);
    doc.line(marginX, 29, pageW - marginX, 29);
    doc.setLineWidth(0.3);
    doc.line(marginX, 30.4, pageW - marginX, 30.4);

    // 2. Judul Laporan & Metadata
    const printedAt = new Date().toLocaleString('id-ID', {
      day: '2-digit', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit',
    });
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11.5);
    doc.setTextColor(15, 23, 42);
    doc.text(String(title).toUpperCase(), pageW / 2, 37.5, { align: 'center' });

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(71, 85, 105);
    doc.text(String(period || 'Periode: Semua Periode'), pageW / 2, 42.5, { align: 'center' });
    doc.text(`Tanggal Cetak: ${printedAt}   |   Dicetak oleh: ${printedBy}`, pageW / 2, 47, { align: 'center' });

    let startY = 51.5;

    // 3. Ringkasan Eksekutif (dari database)
    if (summary && typeof summary === 'object') {
      const SUM_LABELS = {
        total_transaksi: ['Total Transaksi', (v) => Number(v).toLocaleString('id-ID')],
        total_unit: ['Total Unit', (v) => `${Number(v).toLocaleString('id-ID')} unit`],
        menunggu: ['Menunggu', (v) => Number(v).toLocaleString('id-ID')],
        disetujui: ['Disetujui', (v) => Number(v).toLocaleString('id-ID')],
        dikembalikan: ['Dikembalikan', (v) => Number(v).toLocaleString('id-ID')],
        total_denda: ['Total Denda', (v) => formatRupiah(v)],
        total_pengembalian: ['Total Pengembalian', (v) => Number(v).toLocaleString('id-ID')],
        terlambat: ['Terlambat', (v) => Number(v).toLocaleString('id-ID')],
        total_jenis_barang: ['Jenis Barang', (v) => Number(v).toLocaleString('id-ID')],
        stok_tersedia: ['Stok Tersedia', (v) => `${Number(v).toLocaleString('id-ID')} unit`],
        sedang_dipinjam: ['Sedang Dipinjam', (v) => `${Number(v).toLocaleString('id-ID')} unit`],
        total_aset: ['Total Aset', (v) => `${Number(v).toLocaleString('id-ID')} unit`],
        total_terlambat: ['Total Terlambat', (v) => Number(v).toLocaleString('id-ID')],
        total_estimasi_denda: ['Estimasi Denda', (v) => formatRupiah(v)],
        total_transaksi_denda: ['Transaksi Berdenda', (v) => Number(v).toLocaleString('id-ID')],
        total_log: ['Total Log', (v) => Number(v).toLocaleString('id-ID')],
      };
      const entries = Object.entries(summary);
      if (entries.length) {
        const summaryLine = entries
          .map(([k, v]) => {
            const [lbl, fmt] = SUM_LABELS[k] || [k.replaceAll('_', ' '), (x) => String(x)];
            return `${lbl}: ${fmt(v)}`;
          })
          .join('   •   ');
        doc.setFillColor(248, 250, 252);
        doc.setDrawColor(203, 213, 225);
        doc.setLineWidth(0.25);
        doc.roundedRect(marginX, startY, pageW - marginX * 2, 9, 1.5, 1.5, 'FD');
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(8);
        doc.setTextColor(15, 23, 42);
        doc.text(summaryLine, pageW / 2, startY + 5.7, { align: 'center', maxWidth: pageW - marginX * 2 - 6 });
        startY += 13;
      }
    }

    // 4. Tabel Data Resmi (AutoTable)
    const formatCell = (col, val) => {
      if (val === null || val === undefined || val === '') return '-';
      if (col === 'denda' || col === 'estimasi_denda') return formatRupiah(val);
      if (col === 'hari_terlambat') return Number(val) > 0 ? `${Number(val)} hari` : '0';
      if (col.startsWith('id_')) return `#${val}`;
      if (col === 'status' || col === 'kondisi' || col === 'kondisi_kembali') {
        const s = String(val);
        return s.charAt(0).toUpperCase() + s.slice(1);
      }
      return String(val);
    };

    const head = [['NO', ...cols.map((c) => c.replaceAll('_', ' ').toUpperCase())]];
    const body = rows.map((r, idx) => [String(idx + 1), ...cols.map((c) => formatCell(c, r[c]))]);

    const colStyles = { 0: { halign: 'center', cellWidth: 10 } };
    cols.forEach((c, idx) => {
      if (['denda', 'estimasi_denda', 'jumlah', 'stok_tersedia', 'sedang_dipinjam', 'total_aset'].includes(c)) {
        colStyles[idx + 1] = { halign: 'right' };
      }
    });

    doc.autoTable({
      startY,
      head,
      body,
      margin: { left: marginX, right: marginX, bottom: 18 },
      theme: 'grid',
      styles: {
        font: 'helvetica',
        fontSize: orientation === 'landscape' ? 7.8 : 8.2,
        cellPadding: 2.3,
        textColor: [30, 41, 59],
        lineColor: [203, 213, 225],
        lineWidth: 0.2,
        overflow: 'linebreak',
      },
      headStyles: {
        fillColor: [6, 78, 59],
        textColor: [255, 255, 255],
        fontStyle: 'bold',
        fontSize: 7.5,
      },
      alternateRowStyles: {
        fillColor: [248, 250, 252],
      },
      columnStyles: colStyles,
    });

    // 5. Blok Tanda Tangan Resmi Instansi
    let sigY = (doc.lastAutoTable?.finalY || startY) + 12;
    if (sigY + 34 > pageH - 14) {
      doc.addPage();
      sigY = 22;
    }

    const tglSurat = new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });
    const leftX = marginX + 32;
    const rightX = pageW - marginX - 36;

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(30, 41, 59);

    doc.text('Mengetahui,', leftX, sigY, { align: 'center' });
    doc.text('Kepala Sarana & Prasarana', leftX, sigY + 4.5, { align: 'center' });
    doc.setFont('helvetica', 'bold');
    doc.text('( ........................................ )', leftX, sigY + 24, { align: 'center' });

    doc.setFont('helvetica', 'normal');
    doc.text(`Dicetak, ${tglSurat}`, rightX, sigY, { align: 'center' });
    doc.text('Petugas Inventaris', rightX, sigY + 4.5, { align: 'center' });
    doc.setFont('helvetica', 'bold');
    doc.text(`( ${printedBy} )`, rightX, sigY + 24, { align: 'center' });

    // 6. Footer Nomor Halaman di setiap halaman
    const totalPages = doc.internal.getNumberOfPages();
    for (let i = 1; i <= totalPages; i++) {
      doc.setPage(i);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7.5);
      doc.setTextColor(148, 163, 184);
      doc.text('Sistem Informasi Peminjaman Alat dan Barang — Dokumen Resmi', marginX, pageH - 8);
      doc.text(`Halaman ${i} dari ${totalPages}`, pageW - marginX, pageH - 8, { align: 'right' });
    }

    doc.save(filename);
    showToast(`PDF laporan berhasil diunduh (${filename})`);
  }

  return {
    escapeHtml,
    formatRupiah,
    todayIso,
    showToast,
    openModal,
    closeModal,
    badgeKondisi,
    badgeStatusPinjam,
    estimateReturnFine,
    renderSkeletonRows,
    renderEmptyState,
    renderPagination,
    renderReportTable,
    renderReportSummary,
    exportRowsCsv,
    exportReportPdf,
    openNotaPeminjaman,
  };
})();
