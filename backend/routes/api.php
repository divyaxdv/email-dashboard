<?php

use Illuminate\Support\Facades\Route;
use App\Http\Controllers\EmailController;

Route::post('/notes', [EmailController::class, 'saveNote']);
