<?php
declare(strict_types=1);

namespace App\Services;

use App\Core\Database;

final class ChatbotService
{
    private array $env = [];

    public function __construct()
    {
        $this->env = $this->loadEnv();
    }

    /**
     * Proses pesan pelanggan/peminjam menggunakan OpenAI-compatible API (OpenAI / Groq / OpenRouter)
     * dengan fallback cerdas berbasis database real-time apabila API key belum diisi atau provider gagal.
     */
    public function reply(array $user, string $message, array $history = []): array
    {
        $context = $this->collectDatabaseContext($user);
        $apiKey = trim((string) ($this->env['AI_API_KEY'] ?? ''));
        $provider = trim((string) ($this->env['AI_PROVIDER'] ?? 'openai'));
        $baseUrl = rtrim(trim((string) ($this->env['AI_BASE_URL'] ?? 'https://api.groq.com/openai/v1')), '/');
        $model = trim((string) ($this->env['AI_MODEL'] ?? 'llama-3.3-70b-versatile'));

        if ($apiKey !== '' && function_exists('curl_init')) {
            $aiText = $this->callOpenAiCompatible($baseUrl, $apiKey, $model, $context, $message, $history);
            if ($aiText !== null && trim($aiText) !== '') {
                $cleanText = preg_replace('/\*\*(.+?)\*\*/s', '$1', trim($aiText));
                $cleanText = str_replace(['**', '__'], '', (string) $cleanText);
                return [
                    'reply' => trim($cleanText),
                    'mode' => 'ai',
                    'provider' => $provider,
                    'model' => $model,
                ];
            }
        }

        return [
            'reply' => $this->localDatabaseReply($message, $context),
            'mode' => 'local_db',
            'provider' => 'database',
            'model' => 'asisten-lokal',
        ];
    }

    private function loadEnv(): array
    {
        $vars = [];
        $path = BASE_PATH . '/.env';
        if (!is_file($path)) {
            return $vars;
        }
        $lines = @file($path, FILE_IGNORE_NEW_LINES | FILE_SKIP_EMPTY_LINES);
        if (!is_array($lines)) {
            return $vars;
        }
        foreach ($lines as $line) {
            $trimmed = trim($line);
            if ($trimmed === '' || str_starts_with($trimmed, '#') || !str_contains($trimmed, '=')) {
                continue;
            }
            [$key, $val] = explode('=', $trimmed, 2);
            $key = trim($key);
            $val = trim($val);
            if ((str_starts_with($val, '"') && str_ends_with($val, '"')) || (str_starts_with($val, "'") && str_ends_with($val, "'"))) {
                $val = substr($val, 1, -1);
            }
            $vars[$key] = $val;
        }
        return $vars;
    }

    private function collectDatabaseContext(array $user): array
    {
        $db = Database::connection();
        $userId = (int) ($user['id_user'] ?? 0);
        $role = (string) ($user['role'] ?? 'peminjam');

        $itemsStmt = $db->query(
            'SELECT b.kode_barang, b.nama_barang, k.nama_kategori, b.stok, b.kondisi
             FROM barang b
             JOIN kategori k ON k.id_kategori = b.id_kategori
             ORDER BY b.nama_barang ASC
             LIMIT 60'
        );
        $items = $itemsStmt->fetchAll();

        if ($role === 'admin' || $role === 'petugas') {
            $stats = [
                'total_barang' => (int) $db->query('SELECT COUNT(*) FROM barang')->fetchColumn(),
                'total_stok' => (int) $db->query('SELECT COALESCE(SUM(stok), 0) FROM barang')->fetchColumn(),
                'menunggu' => (int) $db->query("SELECT COUNT(*) FROM peminjaman WHERE status = 'menunggu'")->fetchColumn(),
                'disetujui' => (int) $db->query("SELECT COUNT(*) FROM peminjaman WHERE status = 'disetujui'")->fetchColumn(),
                'terlambat' => (int) $db->query("SELECT COUNT(*) FROM peminjaman WHERE status = 'disetujui' AND tgl_kembali_rencana < CURDATE()")->fetchColumn(),
                'total_pengembalian' => (int) $db->query('SELECT COUNT(*) FROM pengembalian')->fetchColumn(),
                'total_denda' => (float) $db->query('SELECT COALESCE(SUM(denda), 0) FROM pengembalian')->fetchColumn(),
            ];
            if ($role === 'admin') {
                $stats['total_users'] = (int) $db->query('SELECT COUNT(*) FROM users')->fetchColumn();
                $stats['total_kategori'] = (int) $db->query('SELECT COUNT(*) FROM kategori')->fetchColumn();
            }

            $pending = $db->query(
                "SELECT p.id_peminjaman, u.nama_lengkap AS peminjam, b.nama_barang, p.jumlah, p.tgl_pinjam, p.tgl_kembali_rencana
                 FROM peminjaman p
                 JOIN users u ON u.id_user = p.id_user
                 JOIN barang b ON b.id_barang = p.id_barang
                 WHERE p.status = 'menunggu'
                 ORDER BY p.id_peminjaman DESC
                 LIMIT 8"
            )->fetchAll();

            $overdue = $db->query(
                "SELECT p.id_peminjaman, u.nama_lengkap AS peminjam, b.nama_barang, p.jumlah, p.tgl_kembali_rencana,
                        DATEDIFF(CURDATE(), p.tgl_kembali_rencana) AS hari_terlambat
                 FROM peminjaman p
                 JOIN users u ON u.id_user = p.id_user
                 JOIN barang b ON b.id_barang = p.id_barang
                 WHERE p.status = 'disetujui' AND p.tgl_kembali_rencana < CURDATE()
                 ORDER BY p.tgl_kembali_rencana ASC
                 LIMIT 8"
            )->fetchAll();

            $lowStock = array_values(array_filter($items, fn($it) => (int) $it['stok'] <= 3));

            return [
                'user_name' => (string) ($user['nama_lengkap'] ?? $user['username'] ?? ucfirst($role)),
                'user_role' => $role,
                'items' => $items,
                'stats' => $stats,
                'pending_loans' => $pending,
                'overdue_loans' => $overdue,
                'low_stock' => $lowStock,
                'active_count' => 0,
                'max_active' => 3,
                'remaining_quota' => 3,
                'total_denda' => $stats['total_denda'],
                'loans' => [],
            ];
        }

        $activeStmt = $db->prepare('SELECT fn_pinjam_aktif(?)');
        $activeStmt->execute([$userId]);
        $activeCount = (int) $activeStmt->fetchColumn();

        $loansStmt = $db->prepare(
            'SELECT p.id_peminjaman, b.nama_barang, p.jumlah, p.tgl_pinjam, p.tgl_kembali_rencana, p.status,
                    pg.tgl_kembali, pg.hari_terlambat, pg.denda,
                    GREATEST(DATEDIFF(CURDATE(), p.tgl_kembali_rencana), 0) AS hari_telat_berjalan
             FROM peminjaman p
             JOIN barang b ON b.id_barang = p.id_barang
             LEFT JOIN pengembalian pg ON pg.id_peminjaman = p.id_peminjaman
             WHERE p.id_user = ?
             ORDER BY p.id_peminjaman DESC
             LIMIT 10'
        );
        $loansStmt->execute([$userId]);
        $loans = $loansStmt->fetchAll();

        $totalDenda = 0.0;
        foreach ($loans as $l) {
            $totalDenda += (float) ($l['denda'] ?? 0);
        }

        return [
            'user_name' => (string) ($user['nama_lengkap'] ?? $user['username'] ?? 'Peminjam'),
            'user_role' => $role,
            'active_count' => $activeCount,
            'max_active' => 3,
            'remaining_quota' => max(0, 3 - $activeCount),
            'total_denda' => $totalDenda,
            'items' => $items,
            'loans' => $loans,
        ];
    }

    private function callOpenAiCompatible(
        string $baseUrl,
        string $apiKey,
        string $model,
        array $context,
        string $message,
        array $history
    ): ?string {
        $itemLines = [];
        foreach ($context['items'] as $it) {
            $itemLines[] = sprintf(
                '- %s (%s, Kategori: %s): stok %d unit, kondisi %s',
                $it['nama_barang'],
                $it['kode_barang'],
                $it['nama_kategori'],
                (int) $it['stok'],
                $it['kondisi']
            );
        }

        $loanLines = [];
        foreach ($context['loans'] as $l) {
            $extra = '';
            if ($l['status'] === 'disetujui' && (int) $l['hari_telat_berjalan'] > 0) {
                $est = (int) $l['hari_telat_berjalan'] * (int) $l['jumlah'] * 2000;
                $extra = sprintf(' [TERLAMBAT %d hari, estimasi denda Rp%s]', (int) $l['hari_telat_berjalan'], number_format($est, 0, ',', '.'));
            } elseif ((float) ($l['denda'] ?? 0) > 0) {
                $extra = sprintf(' [Denda: Rp%s]', number_format((float) $l['denda'], 0, ',', '.'));
            }
            $loanLines[] = sprintf(
                '- #%d %s (%d unit) | Pinjam: %s | Rencana Kembali: %s | Status: %s%s',
                (int) $l['id_peminjaman'],
                $l['nama_barang'],
                (int) $l['jumlah'],
                $l['tgl_pinjam'],
                $l['tgl_kembali_rencana'],
                $l['status'],
                $extra
            );
        }

        $role = $context['user_role'];
        if ($role === 'admin' || $role === 'petugas') {
            $st = $context['stats'] ?? [];
            $pendingLines = array_map(
                fn($l) => sprintf('- #%d %s meminjam %s (%d unit) | %s s/d %s', (int) $l['id_peminjaman'], $l['peminjam'], $l['nama_barang'], (int) $l['jumlah'], $l['tgl_pinjam'], $l['tgl_kembali_rencana']),
                $context['pending_loans'] ?? []
            );
            $overdueLines = array_map(
                fn($l) => sprintf('- #%d %s | %s (%d unit) | jatuh tempo %s (terlambat %d hari, est. denda Rp%s)', (int) $l['id_peminjaman'], $l['peminjam'], $l['nama_barang'], (int) $l['jumlah'], $l['tgl_kembali_rencana'], (int) $l['hari_terlambat'], number_format((int) $l['hari_terlambat'] * (int) $l['jumlah'] * 2000, 0, ',', '.')),
                $context['overdue_loans'] ?? []
            );
            $lowLines = array_map(
                fn($it) => sprintf('- %s (%s): sisa %d unit (%s)', $it['nama_barang'], $it['kode_barang'], (int) $it['stok'], $it['kondisi']),
                $context['low_stock'] ?? []
            );

            $roleFitur = $role === 'admin'
                ? '- Hak akses Admin penuh: Dashboard & Grafik, Manajemen Pengguna, Kategori, Barang & Barcode (termasuk scan USB & cetak label sesuai jumlah stok), Persetujuan/Penolakan (alasan opsional), Pengembalian & Denda otomatis, Cetak Nota 80 mm, Laporan Resmi PDF Instansi & CSV (Peminjaman, Pengembalian, Inventaris, Keterlambatan, Denda, Log Aktivitas), serta Backup & Restore Database SQL.'
                : '- Hak akses Petugas: Dashboard, Data Barang (lihat & tambah barang), Persetujuan/Penolakan pengajuan (alasan opsional), Proses Pengembalian & Denda otomatis, Cetak Nota 80 mm, Laporan Resmi PDF Instansi & CSV (5 jenis laporan), serta Profil Saya. Petugas tidak mengelola akun admin.';

            $systemPrompt = implode("\n", [
                sprintf('Anda adalah Asisten AI operasional untuk %s (%s) pada Sistem Informasi Peminjaman Alat dan Barang.', strtoupper($role), $context['user_name']),
                'Jawablah dengan bahasa Indonesia yang profesional, ringkas, jelas, dan akurat HANYA berdasarkan data real-time di bawah ini.',
                'Jangan mengarang angka, transaksi, atau fitur yang tidak ada.',
                'Gunakan teks polos tanpa format Markdown (jangan gunakan tanda **, __, atau #).',
                '',
                'FITUR & ATURAN SISTEM:',
                $roleFitur,
                '- Batas peminjaman aktif per peminjam: maksimal 3 barang (bisa diajukan sekaligus).',
                '- Tarif denda keterlambatan: Rp2.000 x Hari Terlambat x Jumlah Barang (dihitung otomatis oleh stored procedure database saat pengembalian).',
                '- Cetak Laporan Resmi: buka menu Laporan -> pilih jenis laporan & filter -> klik tombol Cetak untuk mengunduh PDF resmi standar instansi (dengan kop surat & blok tanda tangan) atau Export CSV.',
                '- Cetak Nota 80 mm: klik tombol Nota pada baris transaksi peminjaman -> klik Cetak.',
                '',
                sprintf(
                    'STATISTIK REAL-TIME: Total Jenis Barang=%d, Total Stok=%d unit, Menunggu Persetujuan=%d, Sedang Dipinjam=%d, Terlambat=%d, Total Pengembalian=%d, Total Denda=Rp%s%s.',
                    (int) ($st['total_barang'] ?? 0),
                    (int) ($st['total_stok'] ?? 0),
                    (int) ($st['menunggu'] ?? 0),
                    (int) ($st['disetujui'] ?? 0),
                    (int) ($st['terlambat'] ?? 0),
                    (int) ($st['total_pengembalian'] ?? 0),
                    number_format((float) ($st['total_denda'] ?? 0), 0, ',', '.'),
                    $role === 'admin' ? sprintf(', Total Pengguna=%d, Total Kategori=%d', (int) ($st['total_users'] ?? 0), (int) ($st['total_kategori'] ?? 0)) : ''
                ),
                '',
                'PENGAJUAN MENUNGGU PERSETUJUAN:',
                $pendingLines ? implode("\n", $pendingLines) : '- Tidak ada pengajuan yang menunggu saat ini.',
                '',
                'PINJAMAN AKTIF TERLAMBAT:',
                $overdueLines ? implode("\n", $overdueLines) : '- Tidak ada pinjaman aktif yang terlambat saat ini.',
                '',
                'BARANG STOK MENIPIS (<= 3 unit):',
                $lowLines ? implode("\n", $lowLines) : '- Semua barang memiliki stok aman (> 3 unit).',
                '',
                'KATALOG INVENTARIS REAL-TIME:',
                $itemLines ? implode("\n", $itemLines) : '- Belum ada data barang.',
            ]);
        } else {
            $systemPrompt = implode("\n", [
                'Anda adalah Asisten AI resmi untuk Sistem Informasi Peminjaman Alat dan Barang.',
                'Jawablah dengan bahasa Indonesia yang ramah, ringkas, jelas, dan akurat HANYA berdasarkan data di bawah ini.',
                'Jangan mengarang stok, barang, atau transaksi yang tidak ada di data.',
                'Gunakan teks polos tanpa format Markdown (jangan gunakan tanda **, __, atau #).',
                '',
                'ATURAN & FITUR SISTEM:',
                '- Maksimal 3 peminjaman aktif per pengguna (status menunggu + disetujui).',
                '- Peminjam dapat mengajukan 1 hingga maksimal 3 barang sekaligus dalam satu pengajuan: buka menu Katalog Barang -> klik Pinjam -> klik "+ Tambah Barang" sesuai sisa kuota aktif.',
                '- Cetak Nota Peminjaman: YA, BISA! Peminjam dapat mencetak nota bukti peminjaman (format struk thermal 80 mm) dengan membuka menu "Riwayat & Denda" -> klik tombol "Nota" pada transaksi yang diinginkan (atau buka "Detail" -> klik "Cetak Nota") -> klik tombol "Cetak".',
                '- Denda keterlambatan: Rp2.000 x Hari Terlambat x Jumlah Barang.',
                '- Alur: Pilih barang di menu Katalog Barang -> klik Pinjam -> isi jumlah & tanggal -> tunggu persetujuan Petugas -> kembalikan tepat waktu ke Petugas.',
                '- Ubah Profil: Peminjam dapat mengubah nama, nomor telepon, dan password di menu "Profil Saya".',
                '',
                sprintf(
                    'DATA PENGGUNA SAAT INI: Nama=%s, Pinjaman Aktif=%d/%d (Sisa kuota: %d), Total Denda Tercatat=Rp%s.',
                    $context['user_name'],
                    $context['active_count'],
                    $context['max_active'],
                    $context['remaining_quota'],
                    number_format($context['total_denda'], 0, ',', '.')
                ),
                '',
                'RIWAYAT PEMINJAMAN PENGGUNA:',
                $loanLines ? implode("\n", $loanLines) : '- Belum ada transaksi peminjaman.',
                '',
                'KATALOG INVENTARIS REAL-TIME:',
                $itemLines ? implode("\n", $itemLines) : '- Belum ada data barang.',
            ]);
        }

        $messages = [['role' => 'system', 'content' => $systemPrompt]];
        foreach (array_slice($history, -6) as $h) {
            if (!is_array($h)) {
                continue;
            }
            $role = ($h['role'] ?? '') === 'assistant' ? 'assistant' : 'user';
            $content = trim((string) ($h['content'] ?? ''));
            if ($content !== '') {
                $messages[] = ['role' => $role, 'content' => mb_substr($content, 0, 500)];
            }
        }
        $messages[] = ['role' => 'user', 'content' => $message];

        $headers = [
            'Content-Type: application/json',
            'Authorization: Bearer ' . $apiKey,
        ];
        if (str_contains($baseUrl, 'openrouter.ai')) {
            $headers[] = 'HTTP-Referer: http://localhost/peminjaman-barang';
            $headers[] = 'X-Title: Sistem Peminjaman Barang';
        }

        $ch = curl_init($baseUrl . '/chat/completions');
        curl_setopt_array($ch, [
            CURLOPT_POST => true,
            CURLOPT_HTTPHEADER => $headers,
            CURLOPT_POSTFIELDS => json_encode([
                'model' => $model,
                'messages' => $messages,
                'temperature' => 0.3,
                'max_tokens' => 450,
            ], JSON_UNESCAPED_UNICODE),
            CURLOPT_RETURNTRANSFER => true,
            CURLOPT_TIMEOUT => 20,
        ]);

        $raw = curl_exec($ch);
        $httpCode = (int) curl_getinfo($ch, CURLINFO_HTTP_CODE);
        $curlErr = curl_error($ch);
        curl_close($ch);

        if ($curlErr !== '' || $httpCode < 200 || $httpCode >= 300 || !is_string($raw)) {
            error_log("Chatbot AI error (HTTP {$httpCode}): {$curlErr} " . substr((string) $raw, 0, 200));
            return null;
        }

        $decoded = json_decode($raw, true);
        return $decoded['choices'][0]['message']['content'] ?? null;
    }

    private function localDatabaseReply(string $message, array $context): string
    {
        $q = mb_strtolower(trim($message));
        $role = $context['user_role'] ?? 'peminjam';

        // Cabang operasional khusus Admin & Petugas
        if ($role === 'admin' || $role === 'petugas') {
            $st = $context['stats'] ?? [];
            if (preg_match('/menunggu|persetujuan|pending|antri/u', $q)) {
                $pending = $context['pending_loans'] ?? [];
                if (!$pending) {
                    return 'Saat ini tidak ada pengajuan peminjaman yang menunggu persetujuan.';
                }
                $lines = ['Terdapat ' . (int) ($st['menunggu'] ?? count($pending)) . ' pengajuan menunggu persetujuan:'];
                foreach ($pending as $l) {
                    $lines[] = "• #{$l['id_peminjaman']} {$l['peminjam']} — {$l['nama_barang']} ({$l['jumlah']} unit, {$l['tgl_pinjam']} s/d {$l['tgl_kembali_rencana']}).";
                }
                return implode("\n", $lines);
            }
            if (preg_match('/terlambat|telat|jatuh tempo|denda/u', $q)) {
                $over = $context['overdue_loans'] ?? [];
                $lines = [
                    'Ringkasan Keterlambatan & Denda:',
                    '• Total denda tercatat: Rp' . number_format((float) ($st['total_denda'] ?? 0), 0, ',', '.'),
                    '• Pinjaman aktif melewati jatuh tempo: ' . (int) ($st['terlambat'] ?? 0),
                ];
                foreach ($over as $l) {
                    $est = (int) $l['hari_terlambat'] * (int) $l['jumlah'] * 2000;
                    $lines[] = "• #{$l['id_peminjaman']} {$l['peminjam']} — {$l['nama_barang']} (telat {$l['hari_terlambat']} hari, est. Rp" . number_format($est, 0, ',', '.') . ').';
                }
                return implode("\n", $lines);
            }
            if (preg_match('/menipis|habis|stok sedikit|kritis/u', $q)) {
                $low = $context['low_stock'] ?? [];
                if (!$low) {
                    return 'Semua barang inventaris saat ini memiliki stok aman (> 3 unit).';
                }
                $lines = ['Daftar barang dengan stok menipis (<= 3 unit):'];
                foreach ($low as $it) {
                    $lines[] = "• {$it['nama_barang']} ({$it['kode_barang']}) — sisa {$it['stok']} unit ({$it['kondisi']}).";
                }
                return implode("\n", $lines);
            }
            if (preg_match('/laporan|pdf|cetak|backup|restore|nota/u', $q)) {
                $lines = [
                    'Panduan Cetak & Ekspor:',
                    '• Laporan PDF Resmi Instansi: buka menu Laporan -> pilih jenis laporan & filter -> klik Cetak untuk mengunduh PDF ber-kop surat dan tanda tangan, atau Export CSV.',
                    '• Nota Struk 80 mm: klik tombol Nota pada baris transaksi peminjaman -> klik Cetak.',
                ];
                if ($role === 'admin') {
                    $lines[] = '• Backup & Restore Database: buka menu Backup & Restore untuk membuat, mengunduh, atau memulihkan file .sql database.';
                }
                return implode("\n", $lines);
            }
            if (preg_match('/statistik|ringkasan|total|dashboard|rekap/u', $q)) {
                $lines = [
                    'Ringkasan Operasional Real-Time:',
                    '• Inventaris: ' . (int) ($st['total_barang'] ?? 0) . ' jenis barang (total stok ' . (int) ($st['total_stok'] ?? 0) . ' unit).',
                    '• Transaksi: ' . (int) ($st['menunggu'] ?? 0) . ' menunggu, ' . (int) ($st['disetujui'] ?? 0) . ' sedang dipinjam (' . (int) ($st['terlambat'] ?? 0) . ' terlambat), ' . (int) ($st['total_pengembalian'] ?? 0) . ' dikembalikan.',
                    '• Total denda tercatat: Rp' . number_format((float) ($st['total_denda'] ?? 0), 0, ',', '.') . '.',
                ];
                if ($role === 'admin') {
                    $lines[] = '• Master data: ' . (int) ($st['total_users'] ?? 0) . ' pengguna & ' . (int) ($st['total_kategori'] ?? 0) . ' kategori.';
                }
                return implode("\n", $lines);
            }
        }

        // 1. Cek apakah pengguna menyebut nama/kode barang tertentu
        $matchedItems = [];
        foreach ($context['items'] as $it) {
            $nama = mb_strtolower((string) $it['nama_barang']);
            $kode = mb_strtolower((string) $it['kode_barang']);
            $kat = mb_strtolower((string) $it['nama_kategori']);
            if (($nama !== '' && str_contains($q, $nama)) || ($kode !== '' && str_contains($q, $kode))) {
                $matchedItems[] = $it;
                continue;
            }
            foreach (preg_split('/\s+/', $nama) ?: [] as $word) {
                if (mb_strlen($word) >= 4 && str_contains($q, $word)) {
                    $matchedItems[] = $it;
                    break;
                }
            }
            if ($kat !== '' && mb_strlen($kat) >= 4 && str_contains($q, $kat) && !in_array($it, $matchedItems, true)) {
                $matchedItems[] = $it;
            }
        }

        if ($matchedItems && !str_contains($q, 'cara') && !str_contains($q, 'denda')) {
            $lines = ["Berikut ketersediaan barang yang cocok di database saat ini:"];
            foreach (array_slice($matchedItems, 0, 6) as $it) {
                $statusStok = (int) $it['stok'] > 0 ? ((int) $it['stok'] . ' unit tersedia') : 'stok habis';
                $lines[] = "• {$it['nama_barang']} ({$it['kode_barang']}) — {$statusStok}, kondisi {$it['kondisi']}.";
            }
            $lines[] = "Anda dapat langsung mengajukannya melalui menu Katalog Barang.";
            return implode("\n", $lines);
        }

        // 2. Denda / keterlambatan
        if (preg_match('/denda|telat|terlambat|jatuh tempo/u', $q)) {
            $lateActive = [];
            foreach ($context['loans'] as $l) {
                if ($l['status'] === 'disetujui' && (int) $l['hari_telat_berjalan'] > 0) {
                    $est = (int) $l['hari_telat_berjalan'] * (int) $l['jumlah'] * 2000;
                    $lateActive[] = "• #{$l['id_peminjaman']} {$l['nama_barang']} ({$l['jumlah']} unit) — terlambat {$l['hari_telat_berjalan']} hari (estimasi Rp" . number_format($est, 0, ',', '.') . ").";
                }
            }
            $lines = [
                "Informasi Denda & Keterlambatan:",
                "• Tarif denda: Rp2.000 × Hari Terlambat × Jumlah Barang.",
                "• Total denda tercatat Anda: Rp" . number_format($context['total_denda'], 0, ',', '.') . ".",
            ];
            if ($lateActive) {
                $lines[] = "Pinjaman aktif yang melewati jatuh tempo:";
                $lines = array_merge($lines, $lateActive);
            } else {
                $lines[] = "Saat ini tidak ada pinjaman aktif Anda yang terlambat.";
            }
            return implode("\n", $lines);
        }

        // 3. Pinjaman aktif / status / kuota saya
        if (preg_match('/kuota|status|pinjaman saya|riwayat|sedang dipinjam|aktif/u', $q)) {
            $lines = [
                "Halo {$context['user_name']}! Berikut ringkasan peminjaman Anda:",
                "• Pinjaman aktif: {$context['active_count']} dari maksimal {$context['max_active']} (sisa kuota: {$context['remaining_quota']}).",
            ];
            if ($context['loans']) {
                $lines[] = "Transaksi terbaru Anda:";
                foreach (array_slice($context['loans'], 0, 4) as $l) {
                    $lines[] = "• #{$l['id_peminjaman']} {$l['nama_barang']} ({$l['jumlah']} unit) — Status: {$l['status']} (Rencana kembali: {$l['tgl_kembali_rencana']}).";
                }
            } else {
                $lines[] = "Anda belum memiliki riwayat pengajuan peminjaman.";
            }
            return implode("\n", $lines);
        }

        // 4. Daftar barang tersedia / stok
        if (preg_match('/barang|stok|tersedia|katalog|daftar|alat|ready/u', $q)) {
            $available = array_values(array_filter($context['items'], fn($it) => (int) $it['stok'] > 0));
            $lines = ["Saat ini terdapat " . count($available) . " jenis barang yang tersedia untuk dipinjam:"];
            foreach (array_slice($available, 0, 8) as $it) {
                $lines[] = "• {$it['nama_barang']} ({$it['nama_kategori']}) — {$it['stok']} unit ({$it['kondisi']}).";
            }
            if (count($available) > 8) {
                $lines[] = "...dan " . (count($available) - 8) . " barang lainnya di menu Katalog Barang.";
            }
            return implode("\n", $lines);
        }

        // 5. Cetak Nota / Struk Peminjaman
        if (preg_match('/nota|struk|bukti|cetak|print/u', $q)) {
            return implode("\n", [
                "Ya, Anda bisa mencetak Nota Bukti Peminjaman (format struk 80 mm)!",
                "Caranya:",
                "1. Buka menu Riwayat & Denda.",
                "2. Klik tombol Nota pada baris transaksi yang ingin dicetak (atau klik Detail -> Cetak Nota).",
                "3. Pada pratinjau nota 80 mm yang muncul, klik tombol Cetak.",
            ]);
        }

        // 6. Panduan / cara meminjam atau mengembalikan
        if (preg_match('/cara|panduan|aturan|pinjam|kembali|bantu|help/u', $q)) {
            return implode("\n", [
                "Panduan Peminjaman Alat & Barang:",
                "1. Buka menu Katalog Barang, pilih barang yang tersedia, lalu klik Ajukan.",
                "2. Isi jumlah barang, tanggal pinjam, dan tanggal rencana kembali.",
                "3. Tunggu persetujuan Petugas (status Menunggu -> Disetujui).",
                "4. Kembalikan barang sesuai jadwal kepada Petugas agar tidak terkena denda Rp2.000/hari/barang.",
                "• Batas maksimal: 3 peminjaman aktif per pengguna.",
            ]);
        }

        // 6. Sapaan / default
        return implode("\n", [
            "Halo {$context['user_name']}! Saya Asisten Peminjaman Barang.",
            "Anda bisa menanyakan hal berikut kepada saya:",
            "• Ketersediaan stok barang (misal: \"Apakah proyektor masih ada?\")",
            "• Status pengajuan & sisa kuota pinjam Anda (saat ini aktif {$context['active_count']}/{$context['max_active']})",
            "• Informasi jatuh tempo & denda keterlambatan",
            "• Cara mengajukan peminjaman & pengembalian",
        ]);
    }
}
