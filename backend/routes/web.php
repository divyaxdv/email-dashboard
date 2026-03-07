<?php

use Illuminate\Support\Facades\Route;
use App\Http\Controllers\GmailController;

Route::get('/auth/google', [GmailController::class, 'redirectToGoogle']);
Route::get('/auth/google/callback', [GmailController::class, 'handleGoogleCallback']);
