<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::create('emails', function (Blueprint $table) {
            $table->id();

            $table->string('message_id')->unique();   // Gmail message id
            $table->string('thread_id');              // Conversation thread
            $table->string('subject')->nullable();    // Email subject
            $table->string('sender')->nullable();     // From address
            $table->string('receiver')->nullable();   // To address
            $table->longText('body')->nullable();     // Full email body
            $table->text('snippet')->nullable();      // Short preview text
            $table->boolean('priority')->default(false); // Backend suggested priority

            $table->timestamps();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('emails');
    }
};
