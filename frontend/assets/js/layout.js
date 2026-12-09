// Modul Layout Utama Bersama — Sidebar Collapsible, Mobile Drawer, Breadcrumb, Dropdown Profil & Sinkronisasi URL
window.AppLayout = (() => {
  const COLLAPSE_KEY = 'sidebar_collapsed';

  function init(config) {
    const {
      user,
      allowedSections = [],
      defaultSection = allowedSections[0] || '',
      onNavigate,
      onLogout,
      onOpenProfile = null,
    } = config;

    const sidebar = document.getElementById('app-sidebar') || document.getElementById('admin-sidebar');
    const backdrop = document.getElementById('sidebar-backdrop');
    const desktopToggle = document.getElementById('toggle-sidebar-desktop');
    const collapseIcon = desktopToggle?.querySelector('.sidebar-collapse-icon');

    // 1. Mobile drawer open/close
    const setMobileOpen = (open) => {
      if (!sidebar || !backdrop) return;
      sidebar.classList.toggle('-translate-x-full', !open);
      backdrop.classList.toggle('hidden', !open);
      document.body.classList.toggle('overflow-hidden', open);
    };

    document.getElementById('open-sidebar')?.addEventListener('click', () => setMobileOpen(true));
    document.getElementById('close-sidebar')?.addEventListener('click', () => setMobileOpen(false));
    backdrop?.addEventListener('click', () => setMobileOpen(false));

    // 2. Desktop collapsible sidebar (persisted in localStorage)
    const applyCollapsed = (collapsed) => {
      if (!sidebar) return;
      sidebar.classList.toggle('is-collapsed', collapsed);
      collapseIcon?.classList.toggle('is-rotated', collapsed);
      desktopToggle?.setAttribute('aria-expanded', String(!collapsed));
      desktopToggle?.setAttribute('title', collapsed ? 'Perluas sidebar' : 'Ciutkan sidebar');
    };

    applyCollapsed(localStorage.getItem(COLLAPSE_KEY) === '1');
    desktopToggle?.addEventListener('click', () => {
      const next = !sidebar?.classList.contains('is-collapsed');
      localStorage.setItem(COLLAPSE_KEY, next ? '1' : '0');
      applyCollapsed(next);
    });

    // 3. Isi info pengguna pada Sidebar & Topbar Dropdown Profil
    const nama = user?.nama_lengkap || user?.username || 'Pengguna';
    const role = user?.role || 'pengguna';
    const initials = nama.split(/\s+/).slice(0, 2).map((w) => w[0]?.toUpperCase() || '').join('') || 'US';

    const setText = (id, val) => {
      const el = document.getElementById(id);
      if (el) el.textContent = val;
    };
    setText('admin-name', nama);
    setText('admin-role', role);
    setText('admin-avatar', initials);
    setText('topbar-user-name', nama);
    setText('topbar-user-role', role);
    setText('topbar-user-avatar', initials);
    setText('dropdown-user-name', nama);
    setText('dropdown-user-username', user?.username ? `@${user.username}` : '');
    setText('dropdown-user-role', role);

    // 4. Dropdown profil di Topbar
    const profileBtn = document.getElementById('profile-menu-btn');
    const profileDropdown = document.getElementById('profile-dropdown');
    const setDropdownOpen = (open) => {
      if (!profileDropdown || !profileBtn) return;
      profileDropdown.classList.toggle('hidden', !open);
      profileBtn.setAttribute('aria-expanded', String(open));
    };

    profileBtn?.addEventListener('click', (e) => {
      e.stopPropagation();
      const isClosed = profileDropdown?.classList.contains('hidden');
      setDropdownOpen(Boolean(isClosed));
    });

    document.addEventListener('click', (e) => {
      if (!profileDropdown || profileDropdown.classList.contains('hidden')) return;
      if (!profileDropdown.contains(e.target) && !profileBtn?.contains(e.target)) {
        setDropdownOpen(false);
      }
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        setDropdownOpen(false);
        setMobileOpen(false);
      }
    });

    document.getElementById('dropdown-profile-btn')?.addEventListener('click', () => {
      setDropdownOpen(false);
      if (typeof onOpenProfile === 'function') onOpenProfile();
    });

    // 5. Logout handler (sidebar bawah + dropdown profil)
    const handleLogout = async () => {
      setDropdownOpen(false);
      if (typeof onLogout === 'function') {
        await onLogout();
      }
    };
    document.getElementById('logout-btn')?.addEventListener('click', handleLogout);
    document.getElementById('dropdown-logout-btn')?.addEventListener('click', handleLogout);

    // 6. Sinkronisasi URL (?section=...) dan navigasi sidebar
    const resolveSectionFromUrl = () => {
      const params = new URLSearchParams(window.location.search);
      const fromQuery = (params.get('section') || '').trim();
      const fromHash = window.location.hash.replace(/^#/, '').trim();
      const candidate = fromQuery || fromHash;
      if (candidate && allowedSections.includes(candidate)) {
        return candidate;
      }
      return defaultSection;
    };

    const syncUrl = (section, push = false) => {
      if (!window.history?.replaceState) return;
      const url = new URL(window.location.href);
      url.searchParams.set('section', section);
      url.hash = '';
      if (push) {
        window.history.pushState({ section }, '', url);
      } else {
        window.history.replaceState({ section }, '', url);
      }
    };

    const navigate = (section, { push = true } = {}) => {
      const safeSection = allowedSections.includes(section) ? section : defaultSection;
      syncUrl(safeSection, push);
      setMobileOpen(false);
      if (typeof onNavigate === 'function') {
        onNavigate(safeSection);
      }
    };

    const bindNavButtons = () => {
      document.querySelectorAll('.nav-btn[data-section]').forEach((btn) => {
        if (btn.dataset.layoutBound === '1') return;
        btn.dataset.layoutBound = '1';
        btn.addEventListener('click', () => navigate(btn.dataset.section, { push: true }));
      });
    };
    bindNavButtons();

    window.addEventListener('popstate', () => {
      navigate(resolveSectionFromUrl(), { push: false });
    });

    return {
      navigate,
      bindNavButtons,
      getInitialSection: resolveSectionFromUrl,
      setMobileOpen,
      updateUserInfo(updatedUser) {
        const nextName = updatedUser?.nama_lengkap || updatedUser?.username || 'Pengguna';
        const nextInitials = nextName.split(/\s+/).slice(0, 2).map((w) => w[0]?.toUpperCase() || '').join('') || 'US';
        setText('admin-name', nextName);
        setText('admin-avatar', nextInitials);
        setText('topbar-user-name', nextName);
        setText('topbar-user-avatar', nextInitials);
        setText('dropdown-user-name', nextName);
      },
    };
  }

  function setHeader({ title, subtitle, breadcrumb = [] }) {
    const titleEl = document.getElementById('page-title');
    const subEl = document.getElementById('page-subtitle');
    const bcEl = document.getElementById('page-breadcrumb');
    if (titleEl && title) titleEl.textContent = title;
    if (subEl && subtitle !== undefined) subEl.textContent = subtitle;
    if (bcEl && breadcrumb.length) {
      const esc = window.UI?.escapeHtml || ((s) => String(s ?? ''));
      bcEl.innerHTML = breadcrumb
        .map((item, idx) => {
          const isLast = idx === breadcrumb.length - 1;
          const sep = idx > 0 ? '<span class="text-slate-300" aria-hidden="true">/</span>' : '';
          return `${sep}<span class="${isLast ? 'font-semibold text-emerald-700' : 'text-slate-400'}">${esc(item)}</span>`;
        })
        .join(' ');
    }
  }

  return { init, setHeader };
})();
