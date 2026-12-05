<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('items', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete(); // من نشر الإعلان
            $table->string('type', 10);                 // lost | found
            $table->string('title', 120);
            $table->string('category', 30);
            $table->text('description');
            $table->string('location', 150);
            $table->date('event_date');                 // تاريخ الفقدان أو العثور
            $table->string('image_path')->nullable();
            $table->string('status', 20)->default('open'); // open | returned
            $table->foreignId('returned_to')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamp('returned_at')->nullable();
            $table->timestamps();

            $table->index(['status', 'category', 'event_date']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('items');
    }
};
