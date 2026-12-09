(() => {
  const REMEMBER_KEY = 'remembered_username';
  let isLoggingIn = false;
  let isRegistering = false;
  let isLoggingOut = false;

  const els = {
    tabButtons: document.querySelectorAll('[data-auth-tab]'),
    loginForm: document.getElementById('login-form'),
    registerForm: document.getElementById('register-form'),
    authTitle: document.getElementById('auth-title'),
    authSubtitle: document.getElementById('auth-subtitle'),
    alertBox: document.getElementById('alert-box'),
    alertIcon: document.getElementById('alert-icon'),
    alertText: document.getElementById('alert-text'),
    sessionBanner: document.getElementById('session-banner'),
    sessionUserText: document.getElementById('session-user-text'),
    sessionLogoutBtn: document.getElementById('session-logout-btn'),
    loginUsername: document.getElementById('login-username'),
    loginPassword: document.getElementById('login-password'),
    capsLockHint: document.getElementById('caps-lock-hint'),
    rememberUsername: document.getElementById('remember-username'),
    loginSubmit: document.getElementById('login-submit'),
    regNama: document.getElementById('reg-nama'),
    regUsername: document.getElementById('reg-username'),
    regTelp: document.getElementById('reg-telp'),
    regPassword: document.getElementById('reg-password'),
    regPasswordConfirm: document.getElementById('reg-password-confirm'),
    regSubmit: document.getElementById('register-submit'),
    strengthBars: document.querySelectorAll('[data-strength-bar]'),
    strengthLabel: document.getElementById('strength-label'),
    matchHint: document.getElementById('match-hint'),
    apiStatusDots: document.querySelectorAll('[data-api-dot]'),
    apiStatusTexts: document.querySelectorAll('[data-api-text]'),
  };

  const TAB_META = {
    login: {
      title: 'Masuk ke Akun Anda',
      subtitle: 'Masukkan username dan password untuk mengakses Sistem Informasi Peminjaman Barang.',
      pageTitle: 'Masuk - Sistem Peminjaman Barang',
    },
    register: {
      title: 'Buat Akun Peminjam',
      subtitle: 'Lengkapi data di bawah untuk mulai mengajukan peminjaman barang.',
      pageTitle: 'Daftar Akun - Sistem Peminjaman Barang',
    },
  };

  function getInitialMode() {
    const params = new URLSearchParams(window.location.search);
    if (params.get('mode') === 'register' || window.location.hash === '#register') {
      return 'register';
    }
    return 'login';
  }

  function showAlert(type, message) {
    if (!els.alertBox) return;
    els.alertBox.classList.remove(
      'hidden',
      'bg-rose-50',
      'border-rose-200',
      'text-rose-800',
      'bg-emerald-50',
      'border-emerald-200',
      'text-emerald-800'
    );

    if (type === 'success') {
      els.alertBox.classList.add('bg-emerald-50', 'border-emerald-200', 'text-emerald-800');
      els.alertIcon.innerHTML =
        '<svg class="h-5 w-5 shrink-0 text-emerald-600" viewBox="0 0 20 20" fill="currentColor"><path fill-rule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.857-9.809a.75.75 0 00-1.214-.882l-3.483 4.79-1.88-1.88a.75.75 0 10-1.06 1.061l2.5 2.5a.75.75 0 001.137-.089l4-5.5z" clip-rule="evenodd"/></svg>';
    } else {
      els.alertBox.classList.add('bg-rose-50', 'border-rose-200', 'text-rose-800');
      els.alertIcon.innerHTML =
        '<svg class="h-5 w-5 shrink-0 text-rose-600" viewBox="0 0 20 20" fill="currentColor"><path fill-rule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.28 7.22a.75.75 0 00-1.06 1.06L8.94 10l-1.72 1.72a.75.75 0 101.06 1.06L10 11.06l1.72 1.72a.75.75 0 101.06-1.06L11.06 10l1.72-1.72a.75.75 0 00-1.06-1.06L10 8.94 8.28 7.22z" clip-rule="evenodd"/></svg>';
    }
    els.alertText.textContent = message;
  }

  function clearAlert() {
    if (!els.alertBox) return;
    els.alertBox.classList.add('hidden');
    els.alertText.textContent = '';
  }

  function clearFieldErrors(form) {
    if (!form) return;
    form.querySelectorAll('[data-error-for]').forEach((el) => {
      el.textContent = '';
      el.classList.add('hidden');
    });
    form.querySelectorAll('input').forEach((input) => {
      input.classList.remove('border-rose-400', 'focus:border-rose-500', 'focus:ring-rose-500/20');
      input.classList.add('border-slate-200', 'focus:border-emerald-600', 'focus:ring-emerald-500/20');
      input.removeAttribute('aria-invalid');
    });
  }

  function setFieldError(form, field, message) {
    if (!form || !message) return;
    const errEl = form.querySelector(`[data-error-for="${field}"]`);
    const input = form.querySelector(`[name="${field}"]`);
    if (errEl) {
      errEl.textContent = message;
      errEl.classList.remove('hidden');
    }
    if (input) {
      input.classList.remove('border-slate-200', 'focus:border-emerald-600', 'focus:ring-emerald-500/20');
      input.classList.add('border-rose-400', 'focus:border-rose-500', 'focus:ring-rose-500/20');
      input.setAttribute('aria-invalid', 'true');
    }
  }

  function applyApiErrors(form, error) {
    if (error && error.errors && typeof error.errors === 'object') {
      const entries = Object.entries(error.errors);
      entries.forEach(([field, messages]) => {
        const msg = Array.isArray(messages) ? messages[0] : String(messages);
        setFieldError(form, field, msg);
      });
      if (entries.length > 0) {
        const firstMsg = Array.isArray(entries[0][1]) ? entries[0][1][0] : String(entries[0][1]);
        showAlert('error', `${error.message} ${firstMsg}`);
        return;
      }
    }
    showAlert('error', error?.message || 'Terjadi kesalahan. Silakan coba lagi.');
  }

  function setSubmitting(button, loading, idleText, loadingText) {
    if (!button) return;
    button.disabled = loading;
    button.setAttribute('aria-busy', String(loading));
    const spinner = button.querySelector('[data-spinner]');
    const label = button.querySelector('[data-btn-label]');
    if (spinner) spinner.classList.toggle('hidden', !loading);
    if (label) label.textContent = loading ? loadingText : idleText;
  }

  function switchTab(mode, { preserveAlert = false, updateUrl = true } = {}) {
    const activeMode = mode === 'register' ? 'register' : 'login';

    els.tabButtons.forEach((btn) => {
      const isActive = btn.dataset.authTab === activeMode;
      btn.setAttribute('aria-selected', String(isActive));
      btn.classList.toggle('bg-white', isActive);
      btn.classList.toggle('text-slate-900', isActive);
      btn.classList.toggle('shadow-sm', isActive);
      btn.classList.toggle('text-slate-600', !isActive);
      btn.classList.toggle('hover:text-slate-900', !isActive);
    });

    if (els.loginForm && els.registerForm) {
      els.loginForm.classList.toggle('hidden', activeMode !== 'login');
      els.registerForm.classList.toggle('hidden', activeMode !== 'register');
    }

    const meta = TAB_META[activeMode];
    if (els.authTitle) els.authTitle.textContent = meta.title;
    if (els.authSubtitle) els.authSubtitle.textContent = meta.subtitle;
    document.title = meta.pageTitle;

    if (!preserveAlert) clearAlert();

    if (updateUrl && window.history?.replaceState) {
      const url = new URL(window.location.href);
      if (activeMode === 'register') {
        url.searchParams.set('mode', 'register');
      } else {
        url.searchParams.delete('mode');
      }
      url.hash = '';
      window.history.replaceState({}, '', url);
    }

    if (activeMode === 'register') {
      els.regNama?.focus();
    } else if (els.loginUsername?.value?.trim()) {
      els.loginPassword?.focus();
    } else {
      els.loginUsername?.focus();
    }
  }

  function evaluatePasswordStrength(password) {
    if (!password) return { score: 0, label: 'Minimal 8 karakter', color: 'bg-slate-200', textColor: 'text-slate-500' };
    let score = 0;
    if (password.length >= 8) score++;
    if (password.length >= 12) score++;
    if (/[A-Z]/.test(password) && /[a-z]/.test(password)) score++;
    if (/\d/.test(password) || /[^a-zA-Z0-9]/.test(password)) score++;

    if (password.length < 8) {
      return { score: 1, label: 'Terlalu pendek (min. 8 karakter)', color: 'bg-rose-500', textColor: 'text-rose-600' };
    }
    if (score <= 2) {
      return { score: 2, label: 'Kekuatan: Cukup', color: 'bg-amber-500', textColor: 'text-amber-600' };
    }
    if (score === 3) {
      return { score: 3, label: 'Kekuatan: Baik', color: 'bg-emerald-500', textColor: 'text-emerald-600' };
    }
    return { score: 4, label: 'Kekuatan: Kuat', color: 'bg-emerald-600', textColor: 'text-emerald-700' };
  }

  function updateStrengthMeter() {
    const val = els.regPassword?.value || '';
    const { score, label, color, textColor } = evaluatePasswordStrength(val);
    els.strengthBars.forEach((bar, idx) => {
      bar.className = 'h-1.5 flex-1 rounded-full transition-colors duration-200';
      bar.classList.add(idx < score ? color : 'bg-slate-200');
    });
    if (els.strengthLabel) {
      els.strengthLabel.textContent = label;
      els.strengthLabel.className = `text-xs font-medium ${textColor}`;
    }
    updatePasswordMatch();
  }

  function updatePasswordMatch() {
    if (!els.matchHint || !els.regPassword || !els.regPasswordConfirm) return;
    const pass = els.regPassword.value;
    const confirm = els.regPasswordConfirm.value;
    if (!confirm) {
      els.matchHint.classList.add('hidden');
      els.matchHint.textContent = '';
      return;
    }
    els.matchHint.classList.remove('hidden', 'text-emerald-600', 'text-rose-600');
    if (pass === confirm) {
      els.matchHint.textContent = 'Password cocok';
      els.matchHint.classList.add('text-emerald-600');
    } else {
      els.matchHint.textContent = 'Konfirmasi password belum cocok';
      els.matchHint.classList.add('text-rose-600');
    }
  }

  function setupPasswordToggles() {
    document.querySelectorAll('[data-toggle-password]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const target = document.getElementById(btn.dataset.togglePassword);
        if (!target) return;
        const show = target.type === 'password';
        target.type = show ? 'text' : 'password';
        btn.setAttribute('aria-label', show ? 'Sembunyikan password' : 'Tampilkan password');
        btn.setAttribute('aria-pressed', String(show));
        btn.querySelector('[data-eye-open]')?.classList.toggle('hidden', show);
        btn.querySelector('[data-eye-closed]')?.classList.toggle('hidden', !show);
        target.focus();
      });
    });
  }

  function setupCapsLockWarning() {
    if (!els.loginPassword || !els.capsLockHint) return;
    const checkCaps = (e) => {
      if (typeof e.getModifierState === 'function') {
        els.capsLockHint.classList.toggle('hidden', !e.getModifierState('CapsLock'));
      }
    };
    els.loginPassword.addEventListener('keyup', checkCaps);
    els.loginPassword.addEventListener('keydown', checkCaps);
    els.loginPassword.addEventListener('blur', () => els.capsLockHint.classList.add('hidden'));
  }

  function checkExistingSession() {
    try {
      const token = localStorage.getItem('api_token');
      const user = JSON.parse(localStorage.getItem('current_user') || 'null');
      if (token && user && els.sessionBanner && els.sessionUserText) {
        els.sessionUserText.textContent = `${user.nama_lengkap || user.username} (${user.role || 'pengguna'})`;
        const dashLink = els.sessionBanner.querySelector('a[href="dashboard.html"]');
        if (dashLink && user.role === 'admin') {
          dashLink.href = 'admin.html';
          dashLink.textContent = 'Ke Halaman Admin';
        }
        els.sessionBanner.classList.remove('hidden');
      }
    } catch {
      // Abaikan data localStorage yang rusak
    }
  }

  async function checkApiHealth() {
    try {
      const res = await fetch('../public/api/health');
      const data = await res.json();
      if (res.ok && data?.success) {
        els.apiStatusDots.forEach((d) => {
          d.classList.remove('bg-amber-400', 'bg-rose-400');
          d.classList.add('bg-emerald-400');
        });
        els.apiStatusTexts.forEach((t) => {
          t.textContent = 'Layanan Siap';
        });
        return;
      }
    } catch {
      // Tangani status offline di bawah
    }
    els.apiStatusDots.forEach((d) => {
      d.classList.remove('bg-amber-400', 'bg-emerald-400');
      d.classList.add('bg-rose-400');
    });
    els.apiStatusTexts.forEach((t) => {
      t.textContent = 'Layanan Tidak Terjangkau';
    });
  }

  // Event listeners
  els.tabButtons.forEach((btn) => {
    btn.addEventListener('click', () => switchTab(btn.dataset.authTab));
  });

  document.querySelectorAll('[data-switch-tab]').forEach((btn) => {
    btn.addEventListener('click', () => switchTab(btn.dataset.switchTab));
  });

  els.sessionLogoutBtn?.addEventListener('click', async () => {
    if (isLoggingOut) return;
    isLoggingOut = true;
    els.sessionLogoutBtn.disabled = true;
    els.sessionLogoutBtn.textContent = 'Keluar...';
    try {
      await api('/logout', { method: 'POST' });
    } catch {
      // Tetap hapus sesi lokal walaupun token sudah kedaluwarsa
    } finally {
      const remembered = localStorage.getItem(REMEMBER_KEY);
      localStorage.clear();
      if (remembered) localStorage.setItem(REMEMBER_KEY, remembered);
      els.sessionBanner?.classList.add('hidden');
      els.sessionLogoutBtn.disabled = false;
      els.sessionLogoutBtn.textContent = 'Keluar';
      isLoggingOut = false;
      showAlert('success', 'Sesi sebelumnya telah diakhiri.');
    }
  });

  els.regPassword?.addEventListener('input', updateStrengthMeter);
  els.regPasswordConfirm?.addEventListener('input', updatePasswordMatch);

  // Hapus error per-field saat pengguna mengetik ulang
  [els.loginForm, els.registerForm].forEach((form) => {
    form?.querySelectorAll('input').forEach((input) => {
      input.addEventListener('input', () => {
        const errEl = form.querySelector(`[data-error-for="${input.name}"]`);
        if (errEl && !errEl.classList.contains('hidden')) {
          errEl.textContent = '';
          errEl.classList.add('hidden');
          input.classList.remove('border-rose-400', 'focus:border-rose-500', 'focus:ring-rose-500/20');
          input.classList.add('border-slate-200', 'focus:border-emerald-600', 'focus:ring-emerald-500/20');
          input.removeAttribute('aria-invalid');
        }
      });
    });
  });

  els.loginForm?.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (isLoggingIn) return;
    clearAlert();
    clearFieldErrors(els.loginForm);

    const username = (els.loginUsername?.value || '').trim();
    const password = els.loginPassword?.value || '';

    let hasClientError = false;
    if (!username) {
      setFieldError(els.loginForm, 'username', 'Username wajib diisi.');
      hasClientError = true;
    }
    if (!password) {
      setFieldError(els.loginForm, 'password', 'Password wajib diisi.');
      hasClientError = true;
    }
    if (hasClientError) return;

    isLoggingIn = true;
    setSubmitting(els.loginSubmit, true, 'Masuk ke Aplikasi', 'Memverifikasi...');
    try {
      const result = await api('/login', {
        method: 'POST',
        auth: false,
        body: { username, password },
      });

      if (els.rememberUsername?.checked) {
        localStorage.setItem(REMEMBER_KEY, username);
      } else {
        localStorage.removeItem(REMEMBER_KEY);
      }

      localStorage.setItem('api_token', result.data.token);
      localStorage.setItem('current_user', JSON.stringify(result.data.user));
      const targetUrl = result.data.user?.role === 'admin' ? 'admin.html' : 'dashboard.html';
      showAlert('success', 'Login berhasil! Mengalihkan ke halaman Anda...');
      setTimeout(() => {
        window.location.href = targetUrl;
      }, 300);
    } catch (error) {
      isLoggingIn = false;
      applyApiErrors(els.loginForm, error);
      setSubmitting(els.loginSubmit, false, 'Masuk ke Aplikasi', 'Memverifikasi...');
    }
  });

  els.registerForm?.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (isRegistering) return;
    clearAlert();
    clearFieldErrors(els.registerForm);

    const namaLengkap = (els.regNama?.value || '').trim();
    const username = (els.regUsername?.value || '').trim();
    const noTelp = (els.regTelp?.value || '').trim();
    const password = els.regPassword?.value || '';
    const passwordConfirmation = els.regPasswordConfirm?.value || '';

    let hasClientError = false;
    if (!namaLengkap) {
      setFieldError(els.registerForm, 'nama_lengkap', 'Nama lengkap wajib diisi.');
      hasClientError = true;
    }
    if (!username) {
      setFieldError(els.registerForm, 'username', 'Username wajib diisi.');
      hasClientError = true;
    } else if (!/^[a-zA-Z0-9._-]{3,50}$/.test(username)) {
      setFieldError(
        els.registerForm,
        'username',
        'Gunakan 3-50 karakter: huruf, angka, titik, garis bawah, atau tanda hubung.'
      );
      hasClientError = true;
    }
    if (noTelp && !/^[0-9+\-\s()]{7,15}$/.test(noTelp)) {
      setFieldError(els.registerForm, 'no_telp', 'Format nomor telepon tidak valid.');
      hasClientError = true;
    }
    if (password.length < 8) {
      setFieldError(els.registerForm, 'password', 'Password minimal 8 karakter.');
      hasClientError = true;
    }
    if (password !== passwordConfirmation) {
      setFieldError(els.registerForm, 'password_confirmation', 'Konfirmasi password tidak cocok.');
      hasClientError = true;
    }
    if (hasClientError) return;

    isRegistering = true;
    setSubmitting(els.registerSubmit, true, 'Daftar Akun', 'Mendaftarkan...');
    try {
      await api('/register', {
        method: 'POST',
        auth: false,
        body: {
          nama_lengkap: namaLengkap,
          username,
          no_telp: noTelp || null,
          password,
          password_confirmation: passwordConfirmation,
        },
      });

      els.registerForm.reset();
      updateStrengthMeter();
      switchTab('login', { preserveAlert: true });
      if (els.loginUsername) els.loginUsername.value = username;
      showAlert('success', `Akun "${username}" berhasil dibuat! Silakan masuk menggunakan password Anda.`);
      els.loginPassword?.focus();
    } catch (error) {
      applyApiErrors(els.registerForm, error);
    } finally {
      isRegistering = false;
      setSubmitting(els.registerSubmit, false, 'Daftar Akun', 'Mendaftarkan...');
    }
  });

  // Inisialisasi awal
  const remembered = localStorage.getItem(REMEMBER_KEY);
  if (remembered && els.loginUsername && els.rememberUsername) {
    els.loginUsername.value = remembered;
    els.rememberUsername.checked = true;
  }

  setupPasswordToggles();
  setupCapsLockWarning();
  checkExistingSession();
  checkApiHealth();
  switchTab(getInitialMode(), { preserveAlert: true, updateUrl: false });
})();
