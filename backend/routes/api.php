<?php

use App\Http\Controllers\Api\AdminController;
use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\ClaimController;
use App\Http\Controllers\Api\ItemController;
use App\Models\Item;
use Illuminate\Support\Facades\Route;
use Illuminate\Support\Facades\Storage;

// ---------- عام ----------
Route::get('/meta', fn () => ['categories' => Item::CATEGORIES, 'types' => Item::TYPES]);

// صور الإعلانات (بدون الحاجة لـ storage:link)
Route::get('/media/{filename}', function (string $filename) {
    abort_unless(preg_match('/^[A-Za-z0-9._-]+$/', $filename), 404);
    abort_unless(Storage::disk('public')->exists('items/' . $filename), 404);

    return Storage::disk('public')->response('items/' . $filename);
});

Route::post('/register', [AuthController::class, 'register'])->middleware('throttle:20,1');
Route::post('/login', [AuthController::class, 'login'])->middleware('throttle:20,1');

// ---------- يحتاج تسجيل دخول ----------
Route::middleware('api.auth')->group(function () {
    Route::post('/logout', [AuthController::class, 'logout']);
    Route::get('/me', [AuthController::class, 'me']);

    Route::get('/items', [ItemController::class, 'index']);
    Route::post('/items', [ItemController::class, 'store']);
    Route::get('/items/{item}', [ItemController::class, 'show']);
    Route::delete('/items/{item}', [ItemController::class, 'destroy']);
    Route::post('/items/{item}/claims', [ClaimController::class, 'store']);
    Route::get('/my', [ItemController::class, 'mine']);

    // ---------- المدير فقط ----------
    Route::middleware('role:admin')->prefix('admin')->group(function () {
        Route::get('/stats', [AdminController::class, 'stats']);
        Route::get('/claims', [AdminController::class, 'claims']);
        Route::get('/claims/{claim}', [AdminController::class, 'showClaim']);
        Route::post('/claims/{claim}/approve', [AdminController::class, 'approve']);
        Route::post('/claims/{claim}/reject', [AdminController::class, 'reject']);
        Route::get('/items', [AdminController::class, 'items']);
    });
});
