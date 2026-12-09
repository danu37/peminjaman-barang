// Konfigurasi terpusat Tailwind CSS v3 Play CDN — Sistem Informasi Peminjaman Barang
window.tailwind = window.tailwind || {};
window.tailwind.config = {
  theme: {
    screens: {
      sm: '640px',
      md: '768px',
      lg: '1024px',
      xl: '1280px',
      '2xl': '1536px',
    },
    extend: {
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'ui-sans-serif', 'system-ui', '-apple-system', 'sans-serif'],
        mono: ['ui-monospace', 'SFMono-Regular', 'Menlo', 'Monaco', 'Consolas', 'monospace'],
      },
      colors: {
        brand: {
          primary: '#047857',       // Emerald 700
          'primary-hover': '#065F46', // Emerald 800
          secondary: '#064E3B',     // Forest Green (Emerald 900)
          soft: '#ECFDF5',          // Emerald 50
          canvas: '#F8FAFC',        // Slate 50
          surface: '#FFFFFF',       // White
          ink: '#1E293B',           // Slate 800
          muted: '#64748B',         // Slate 500
          border: '#E2E8F0',        // Slate 200
        },
      },
      boxShadow: {
        card: '0 1px 2px 0 rgba(15, 23, 42, 0.05), 0 1px 3px 0 rgba(15, 23, 42, 0.04)',
        elevated: '0 10px 25px -5px rgba(15, 23, 42, 0.08), 0 4px 10px -4px rgba(15, 23, 42, 0.04)',
        modal: '0 24px 48px -12px rgba(15, 23, 42, 0.22)',
      },
      borderRadius: {
        control: '0.75rem', // 12px (input, select, button)
        card: '1rem',       // 16px (card, table wrapper)
        modal: '1.5rem',    // 24px (modal dialog)
      },
    },
  },
};
