<?php

use Illuminate\Support\Facades\Route;

Route::get('/', fn () => response()->json([
    'app' => 'Lost & Found API',
    'status' => 'running',
    'try' => url('/api/meta'),
]));
