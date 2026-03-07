<?php

use Illuminate\Support\Facades\Route;
use App\Http\Controllers\EmailController;

Route::post('/sync-emails', [EmailController::class, 'syncEmails']);
Route::get('/emails', [EmailController::class, 'getEmails']);
Route::get('/emails/{thread_id}', [EmailController::class, 'getThread']);
Route::get('/search', [EmailController::class, 'searchEmails']);
Route::post('/reply', [EmailController::class, 'replyEmail']);
Route::post('/notes', [EmailController::class, 'saveNote']);
