<?php
declare(strict_types=1);

namespace App\Controllers;

use App\Services\ChatbotService;

final class ChatbotController extends BaseController
{
    public function chat(array $p, array $user): never
    {
        $d = $this->body();
        $this->validate($d, [
            'message' => 'required|string|max:500',
        ]);

        $history = is_array($d['history'] ?? null) ? $d['history'] : [];
        $this->run(
            fn() => (new ChatbotService())->reply($user, trim((string) $d['message']), $history),
            'Balasan asisten berhasil dibuat'
        );
    }
}
