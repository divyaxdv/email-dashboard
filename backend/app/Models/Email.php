<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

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
        'internal_date',
        'priority'
    ];

    protected $casts = [
        'internal_date' => 'datetime',
    ];

    public function attachments(): HasMany
    {
        return $this->hasMany(Attachment::class);
    }
}
