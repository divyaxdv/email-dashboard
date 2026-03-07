<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Email extends Model
{
    protected $fillable = [
        'message_id',
        'thread_id',
        'subject',
        'sender',
        'receiver',
        'body',
        'snippet',
        'priority'
    ];
}
