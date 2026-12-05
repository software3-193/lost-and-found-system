<?php

// يسمح للـ frontend (أي منفذ/ملف محلي) بالاتصال بالـ API. غيّر '*' لدومين الإنتاج لاحقاً.
return [
    'paths' => ['api/*'],
    'allowed_methods' => ['*'],
    'allowed_origins' => ['*'],
    'allowed_origins_patterns' => [],
    'allowed_headers' => ['*'],
    'exposed_headers' => [],
    'max_age' => 0,
    'supports_credentials' => false,
];
