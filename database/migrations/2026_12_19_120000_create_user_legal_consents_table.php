<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::table('users', function (Blueprint $table) {
            if (!Schema::hasColumn('users', 'terms_accepted_version')) {
                $table->string('terms_accepted_version', 32)->nullable()->after('preferences');
            }
            if (!Schema::hasColumn('users', 'privacy_acknowledged_version')) {
                $table->string('privacy_acknowledged_version', 32)->nullable()->after('terms_accepted_version');
            }
            if (!Schema::hasColumn('users', 'legal_accepted_at')) {
                $table->timestamp('legal_accepted_at')->nullable()->after('privacy_acknowledged_version');
            }
        });

        if (!Schema::hasTable('user_consents')) {
            Schema::create('user_consents', function (Blueprint $table) {
                $table->bigIncrements('id');
                $table->foreignId('user_id')->constrained('users')->cascadeOnDelete();
                $table->string('document_type', 48);
                $table->string('document_version', 32);
                $table->string('action', 24)->default('accepted');
                $table->string('source', 32)->default('register');
                $table->string('locale', 8)->default('en');
                $table->string('ip_address', 64)->nullable();
                $table->string('user_agent', 255)->nullable();
                $table->timestamp('created_at')->useCurrent();

                $table->index(['user_id', 'document_type', 'created_at']);
            });
        }
    }

    public function down(): void
    {
        Schema::dropIfExists('user_consents');

        Schema::table('users', function (Blueprint $table) {
            if (Schema::hasColumn('users', 'legal_accepted_at')) {
                $table->dropColumn('legal_accepted_at');
            }
            if (Schema::hasColumn('users', 'privacy_acknowledged_version')) {
                $table->dropColumn('privacy_acknowledged_version');
            }
            if (Schema::hasColumn('users', 'terms_accepted_version')) {
                $table->dropColumn('terms_accepted_version');
            }
        });
    }
};
