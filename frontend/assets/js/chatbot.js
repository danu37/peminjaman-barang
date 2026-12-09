// Widget Floating Chatbot AI untuk Semua Role (Admin, Petugas, & Peminjam)
(() => {
  let user = null;
  try {
    user = JSON.parse(localStorage.getItem('current_user') || 'null');
  } catch {
    return;
  }
  if (!user || !['admin', 'petugas', 'peminjam'].includes(user.role)) return;

  const esc = window.UI?.escapeHtml || ((v) => String(v ?? ''));
  const history = [];
  let isOpen = false;
  let isSending = false;

  const ROLE_CONFIG = {
    admin: {
      title: 'Asisten AI Admin',
      subtitle: 'Statistik, stok menipis, laporan PDF & backup',
      welcome: (name) => `Halo ${name}! Saya Asisten AI Admin.\nTanyakan ringkasan statistik, pengajuan menunggu, barang terlambat, stok menipis, atau panduan laporan PDF & backup database.`,
      prompts: [
        'Ringkasan statistik inventaris & transaksi',
        'Ada pengajuan yang menunggu?',
        'Cek barang terlambat & stok menipis',
        'Cara cetak laporan PDF & backup DB',
      ],
    },
    petugas: {
      title: 'Asisten AI Petugas',
      subtitle: 'Persetujuan, pengembalian, denda & laporan',
      welcome: (name) => `Halo ${name}! Saya Asisten AI Petugas.\nTanyakan daftar pengajuan menunggu, pinjaman terlambat, stok menipis, atau panduan proses pengembalian & laporan PDF.`,
      prompts: [
        'Ada pengajuan yang menunggu persetujuan?',
        'Cek pinjaman yang terlambat',
        'Cek barang dengan stok menipis',
        'Cara cetak laporan PDF & nota 80 mm',
      ],
    },
    peminjam: {
      title: 'Asisten Peminjaman',
      subtitle: 'Tanya stok, status pinjam, denda & nota',
      welcome: (name) => `Halo ${name}! Saya Asisten AI Peminjaman Barang.\nTanyakan stok barang, status pengajuan, kuota pinjam, info denda, atau cara cetak nota.`,
      prompts: [
        'Barang apa yang tersedia?',
        'Cek pinjaman & kuota saya',
        'Info denda & keterlambatan',
        'Cara mengajukan pinjaman & cetak nota',
      ],
    },
  };
  const cfg = ROLE_CONFIG[user.role] || ROLE_CONFIG.peminjam;
  const QUICK_PROMPTS = cfg.prompts;

  const root = document.createElement('div');
  root.id = 'ai-chatbot-root';
  root.className = 'no-print fixed bottom-5 right-5 z-40 flex flex-col items-end gap-3';
  root.innerHTML = `
    <!-- Panel Chat -->
    <section id="ai-chat-panel" aria-label="Asisten AI Peminjaman" class="hidden w-[calc(100vw-2rem)] max-w-sm flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-2xl shadow-slate-900/15 sm:w-96">
      <!-- Header -->
      <div class="flex items-center justify-between bg-gradient-to-r from-[#064E3B] to-emerald-700 px-4 py-3.5 text-white">
        <div class="flex items-center gap-2.5">
          <span class="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/15 backdrop-blur-sm">
            <svg class="h-5 w-5 text-emerald-200" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
              <path stroke-linecap="round" stroke-linejoin="round" d="M9.813 15.904L9 18.75l-.813-2.846a4.5 4.5 0 00-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 003.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 003.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 00-3.09 3.09zM18.259 8.715L18 9.75l-.259-1.035a3.375 3.375 0 00-2.455-2.456L14.25 6l1.036-.259a3.375 3.375 0 002.455-2.456L18 2.25l.259 1.035a3.375 3.375 0 002.456 2.456L21.75 6l-1.035.259a3.375 3.375 0 00-2.456 2.456z"/>
            </svg>
          </span>
          <div>
            <div class="flex items-center gap-2">
              <h3 class="text-sm font-bold leading-tight">${esc(cfg.title)}</h3>
              <span id="ai-chat-mode" class="rounded-full bg-white/15 px-2 py-0.5 text-[10px] font-semibold text-emerald-100">Siap</span>
            </div>
            <p class="text-[11px] text-emerald-100/80">${esc(cfg.subtitle)}</p>
          </div>
        </div>
        <div class="flex items-center gap-1">
          <button id="ai-chat-reset" type="button" title="Mulai ulang percakapan" class="rounded-lg p-1.5 text-emerald-100 transition hover:bg-white/15 hover:text-white">
            <svg class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0l3.181 3.183a8.25 8.25 0 0013.803-3.7M4.031 9.865a8.25 8.25 0 0113.803-3.7l3.181 3.182m0-4.991v4.99"/></svg>
          </button>
          <button id="ai-chat-close" type="button" title="Tutup chat" class="rounded-lg p-1.5 text-emerald-100 transition hover:bg-white/15 hover:text-white">
            <svg class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12"/></svg>
          </button>
        </div>
      </div>

      <!-- Daftar Pesan -->
      <div id="ai-chat-messages" class="flex max-h-[340px] min-h-[240px] flex-col gap-3 overflow-y-auto bg-slate-50/70 p-4 text-xs leading-relaxed"></div>

      <!-- Saran Cepat -->
      <div id="ai-chat-suggestions" class="flex flex-wrap gap-1.5 border-t border-slate-100 bg-white px-3.5 py-2.5">
        ${QUICK_PROMPTS.map(
          (p) => `<button type="button" data-quick-prompt="${esc(p)}" class="rounded-full border border-emerald-200 bg-emerald-50/70 px-2.5 py-1 text-[11px] font-medium text-emerald-800 transition hover:bg-emerald-100">${esc(p)}</button>`
        ).join('')}
      </div>

      <!-- Input Form -->
      <form id="ai-chat-form" class="flex items-center gap-2 border-t border-slate-200 bg-white p-3">
        <input id="ai-chat-input" type="text" maxlength="500" autocomplete="off" placeholder="Ketik pertanyaan Anda..." class="min-h-[38px] flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-800 placeholder-slate-400 focus:border-emerald-700 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-700/20">
        <button id="ai-chat-send" type="submit" aria-label="Kirim pesan" class="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-700 text-white shadow-sm transition hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-55">
          <svg class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M6 12L3.269 3.126A59.768 59.768 0 0121.485 12 59.77 59.77 0 013.27 20.876L5.999 12zm0 0h7.5"/></svg>
        </button>
      </form>
    </section>

    <!-- Tombol Floating -->
    <button id="ai-chat-toggle" type="button" aria-expanded="false" aria-controls="ai-chat-panel" class="group flex items-center gap-2.5 rounded-full bg-emerald-700 px-4 py-3 text-sm font-semibold text-white shadow-lg shadow-emerald-900/25 transition hover:bg-emerald-800">
      <svg class="h-5 w-5 text-emerald-200" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.9" aria-hidden="true">
        <path stroke-linecap="round" stroke-linejoin="round" d="M8.625 9.75a.375.375 0 11-.75 0 .375.375 0 01.75 0zm0 0H8.25m4.125 0a.375.375 0 11-.75 0 .375.375 0 01.75 0zm0 0H12m4.125 0a.375.375 0 11-.75 0 .375.375 0 01.75 0zm0 0h-.375m-13.5 3.01c0 1.6 1.123 2.994 2.707 3.227 1.087.16 2.185.283 3.293.369V21l4.184-4.183a1.14 1.14 0 01.778-.332 48.294 48.294 0 005.83-.498c1.585-.233 2.708-1.626 2.708-3.228V6.741c0-1.602-1.123-2.995-2.707-3.228A48.394 48.394 0 0012 3c-2.392 0-4.744.175-7.043.513C3.373 3.746 2.25 5.14 2.25 6.741v6.018z"/>
      </svg>
      <span class="hidden sm:inline">Asisten AI</span>
    </button>
  `;
  document.body.appendChild(root);

  const panel = document.getElementById('ai-chat-panel');
  const toggleBtn = document.getElementById('ai-chat-toggle');
  const closeBtn = document.getElementById('ai-chat-close');
  const resetBtn = document.getElementById('ai-chat-reset');
  const msgBox = document.getElementById('ai-chat-messages');
  const form = document.getElementById('ai-chat-form');
  const input = document.getElementById('ai-chat-input');
  const sendBtn = document.getElementById('ai-chat-send');
  const modeBadge = document.getElementById('ai-chat-mode');

  function formatBotText(text) {
    return esc(text)
      .replace(/\*\*(.+?)\*\*/g, '<strong class="font-semibold text-slate-900">$1</strong>')
      .replace(/\*\*/g, '')
      .replace(/^#{1,6}\s+/gm, '')
      .replace(/\n/g, '<br>');
  }

  function appendMessage(role, text) {
    const isUser = role === 'user';
    const row = document.createElement('div');
    row.className = `flex ${isUser ? 'justify-end' : 'justify-start'}`;
    row.innerHTML = isUser
      ? `<div class="max-w-[85%] rounded-2xl rounded-br-md bg-emerald-700 px-3.5 py-2.5 text-white shadow-sm">${esc(text)}</div>`
      : `<div class="max-w-[88%] rounded-2xl rounded-bl-md border border-slate-200 bg-white px-3.5 py-2.5 text-slate-700 shadow-sm">${formatBotText(text)}</div>`;
    msgBox.appendChild(row);
    msgBox.scrollTop = msgBox.scrollHeight;
  }

  function showTyping() {
    const el = document.createElement('div');
    el.id = 'ai-typing-indicator';
    el.className = 'flex justify-start';
    el.innerHTML = `
      <div class="inline-flex items-center gap-1 rounded-2xl rounded-bl-md border border-slate-200 bg-white px-3.5 py-2.5 text-slate-400 shadow-sm">
        <span class="h-1.5 w-1.5 animate-bounce rounded-full bg-emerald-600"></span>
        <span class="h-1.5 w-1.5 animate-bounce rounded-full bg-emerald-600" style="animation-delay:120ms"></span>
        <span class="h-1.5 w-1.5 animate-bounce rounded-full bg-emerald-600" style="animation-delay:240ms"></span>
      </div>`;
    msgBox.appendChild(el);
    msgBox.scrollTop = msgBox.scrollHeight;
  }

  function removeTyping() {
    document.getElementById('ai-typing-indicator')?.remove();
  }

  function renderWelcome() {
    msgBox.innerHTML = '';
    const firstName = (user.nama_lengkap || user.username || 'Pengguna').split(' ')[0];
    appendMessage('assistant', cfg.welcome(firstName));
  }

  function setOpen(open) {
    isOpen = open;
    panel.classList.toggle('hidden', !open);
    panel.classList.toggle('flex', open);
    toggleBtn.setAttribute('aria-expanded', String(open));
    if (open) {
      if (!msgBox.children.length) renderWelcome();
      setTimeout(() => input?.focus(), 60);
    }
  }

  async function sendMessage(text) {
    const clean = text.trim();
    if (!clean || isSending) return;
    isSending = true;
    sendBtn.disabled = true;
    input.value = '';

    appendMessage('user', clean);
    showTyping();

    try {
      const res = await api('/chatbot', {
        method: 'POST',
        body: { message: clean, history: history.slice(-6) },
      });
      removeTyping();
      const reply = res.data?.reply || 'Maaf, saya belum bisa memproses pertanyaan tersebut.';
      appendMessage('assistant', reply);

      history.push({ role: 'user', content: clean });
      history.push({ role: 'assistant', content: reply });
      if (history.length > 12) history.splice(0, history.length - 12);

      if (modeBadge) {
        modeBadge.textContent = res.data?.mode === 'ai' ? 'AI Aktif' : 'Asisten DB';
      }
    } catch (err) {
      removeTyping();
      appendMessage('assistant', `Maaf, terjadi kendala: ${err.message || 'Gagal menghubungi asisten.'}`);
    } finally {
      isSending = false;
      sendBtn.disabled = false;
      input.focus();
    }
  }

  toggleBtn.addEventListener('click', () => setOpen(!isOpen));
  closeBtn.addEventListener('click', () => setOpen(false));
  resetBtn.addEventListener('click', () => {
    history.length = 0;
    renderWelcome();
  });

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    sendMessage(input.value);
  });

  root.querySelectorAll('[data-quick-prompt]').forEach((btn) => {
    btn.addEventListener('click', () => sendMessage(btn.dataset.quickPrompt));
  });
})();
