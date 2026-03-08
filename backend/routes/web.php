<?php

use Illuminate\Support\Facades\Route;
use App\Http\Controllers\GmailController;
use App\Http\Controllers\EmailController;

Route::get('/test-sync', [EmailController::class, 'syncEmails']);
Route::get('/auth/google', [GmailController::class, 'redirectToGoogle']);
Route::get('/auth/google/callback', [GmailController::class, 'handleGoogleCallback']);

Route::prefix('api')->group(function () {
    Route::get('/auth/exchange-key', [GmailController::class, 'exchangeKey']);
    Route::post('/sync-emails', [EmailController::class, 'syncEmails']);
    Route::post('/sync-thread', [EmailController::class, 'syncThreadOnly']);
    Route::get('/emails', [EmailController::class, 'getEmails']);
    Route::get('/emails/{thread_id}', [EmailController::class, 'getThread']);
    Route::get('/search', [EmailController::class, 'searchEmails']);
    Route::post('/reply', [EmailController::class, 'replyEmail']);
    Route::get('/attachments/{message_id}/{attachment_id}', [EmailController::class, 'downloadAttachment'])
        ->where(['message_id' => '[a-zA-Z0-9_-]+', 'attachment_id' => '[a-zA-Z0-9_-]+']);
});
