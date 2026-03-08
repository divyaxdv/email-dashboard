<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Attachment extends Model
{
    protected $fillable = [
        'email_id',
        'message_id',
        'attachment_id',
        'filename',
        'mime_type',
        'size',
    ];

    public function email(): BelongsTo
    {
        return $this->belongsTo(Email::class);
    }
}
