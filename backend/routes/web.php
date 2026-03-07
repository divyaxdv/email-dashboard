<?php

use Illuminate\Support\Facades\Route;
use App\Http\Controllers\GmailController;
use App\Http\Controllers\EmailController;

Route::get('/test-sync', [EmailController::class, 'syncEmails']);
Route::get('/auth/google', [GmailController::class, 'redirectToGoogle']);
Route::get('/auth/google/callback', [GmailController::class, 'handleGoogleCallback']);
