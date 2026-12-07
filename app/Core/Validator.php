<?php
namespace App\Core;

final class Validator
{
    public static function validate(array $data, array $rules): array
    {
        $errors = [];
        foreach ($rules as $field => $fieldRules) {
            $value = $data[$field] ?? null;
            $ruleList = explode('|', $fieldRules);
            $isStringField = in_array('string', $ruleList, true);
            foreach ($ruleList as $rule) {
                [$name, $arg] = array_pad(explode(':', $rule, 2), 2, null);
                $missing = $value === null || $value === '';
                if ($name === 'sometimes' && !array_key_exists($field, $data)) break;
                if ($name === 'nullable' && $missing) break;
                if ($name === 'required' && $missing) $errors[$field][] = 'Wajib diisi.';
                if ($missing) continue;
                if ($name === 'string' && !is_string($value)) $errors[$field][] = 'Harus berupa teks.';
                if ($name === 'integer' && filter_var($value, FILTER_VALIDATE_INT) === false) $errors[$field][] = 'Harus berupa bilangan bulat.';
                if ($name === 'min') {
                    if ($isStringField && is_string($value) && mb_strlen($value) < (int)$arg) {
                        $errors[$field][] = "Minimal {$arg} karakter.";
                    } elseif (!$isStringField && is_numeric($value) && (float)$value < (float)$arg) {
                        $errors[$field][] = "Minimal {$arg}.";
                    }
                }
                if ($name === 'max' && is_string($value) && mb_strlen($value) > (int)$arg) $errors[$field][] = "Maksimal {$arg} karakter.";
                if ($name === 'email' && !filter_var($value, FILTER_VALIDATE_EMAIL)) $errors[$field][] = 'Format email tidak valid.';
                if ($name === 'date' && !self::validDate((string)$value)) $errors[$field][] = 'Format tanggal tidak valid (YYYY-MM-DD).';
                if ($name === 'in' && !in_array((string)$value, explode(',', (string)$arg), true)) $errors[$field][] = 'Pilihan tidak valid.';
            }
        }
        if ($errors) Response::error('Validasi gagal.', 422, $errors);
        return $data;
    }

    private static function validDate(string $value): bool
    {
        $d = \DateTime::createFromFormat('!Y-m-d', $value);
        return $d && $d->format('Y-m-d') === $value;
    }
}
