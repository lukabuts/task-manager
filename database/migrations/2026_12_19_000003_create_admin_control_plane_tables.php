<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::table('users', function (Blueprint $table) {
            if (!Schema::hasColumn('users', 'suspended_at')) {
                $table->timestamp('suspended_at')->nullable()->after('email_verified_at');
            }
            if (!Schema::hasColumn('users', 'suspended_reason')) {
                $table->string('suspended_reason', 255)->nullable()->after('suspended_at');
            }
        });

        if (!Schema::hasTable('app_settings')) {
            Schema::create('app_settings', function (Blueprint $table) {
                $table->string('key', 100)->primary();
                $table->json('value');
                $table->foreignId('updated_by')->nullable()->constrained('users')->nullOnDelete();
                $table->timestamps();
            });
        }

        if (!Schema::hasTable('admin_audit_logs')) {
            Schema::create('admin_audit_logs', function (Blueprint $table) {
                $table->bigIncrements('id');
                $table->string('actor_email', 255);
                $table->string('action', 100)->index();
                $table->string('target_type', 64);
                $table->string('target_id', 64)->nullable();
                $table->string('severity', 16)->default('info');
                $table->json('metadata')->nullable();
                $table->string('ip_address', 64)->nullable();
                $table->timestamp('created_at')->useCurrent()->index();
            });
        }

        // Harden existing admin account only if OAuth account is already linked
        $adminEmail = strtolower(trim((string) config('services.admin.email', 'butskhrikidzeluka0@gmail.com')));
        if ($adminEmail !== '' && Schema::hasTable('social_accounts')) {
            $adminUser = DB::table('users')
                ->whereRaw('LOWER(email) = ?', [$adminEmail])
                ->first();

            if ($adminUser) {
                $hasOAuth = DB::table('social_accounts')
                    ->where('user_id', $adminUser->id)
                    ->exists();

                if ($hasOAuth) {
                    DB::table('users')
                        ->where('id', $adminUser->id)
                        ->update(['password' => null]);

                    // Revoke legacy non-OAuth-bound tokens for admin so next login creates a verified admin-oauth token
                    $tokens = DB::table('personal_access_tokens')
                        ->where('tokenable_id', $adminUser->id)
                        ->where('tokenable_type', 'App\\Models\\User')
                        ->get(['id', 'abilities']);

                    foreach ($tokens as $tok) {
                        $abilities = json_decode((string) ($tok->abilities ?? '[]'), true);
                        if (!is_array($abilities) || !in_array('admin-oauth', $abilities, true)) {
                            DB::table('personal_access_tokens')->where('id', $tok->id)->delete();
                        }
                    }
                }
            }
        }
    }

    public function down(): void
    {
        Schema::dropIfExists('admin_audit_logs');
        Schema::dropIfExists('app_settings');

        Schema::table('users', function (Blueprint $table) {
            if (Schema::hasColumn('users', 'suspended_reason')) {
                $table->dropColumn('suspended_reason');
            }
            if (Schema::hasColumn('users', 'suspended_at')) {
                $table->dropColumn('suspended_at');
            }
        });
    }
};
