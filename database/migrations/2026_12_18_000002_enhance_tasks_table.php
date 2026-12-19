<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::table('tasks', function (Blueprint $table) {
            $table->foreignId('group_id')->nullable()->after('user_id')->constrained('groups')->cascadeOnDelete();
            $table->foreignId('assignee_id')->nullable()->after('group_id')->constrained('users')->nullOnDelete();
            $table->string('status', 24)->default('todo')->after('name');
            $table->unsignedInteger('position')->default(0)->after('status');
            $table->unsignedInteger('task_number')->nullable()->after('position');
            $table->dateTime('start_date')->nullable()->after('due_date');
            $table->unsignedInteger('estimated_minutes')->nullable()->after('priority');

            $table->string('name', 160)->change();
            $table->dateTime('due_date')->nullable()->change();
            $table->text('description')->nullable()->change();

            $table->index(['group_id', 'status', 'position']);
            $table->index(['assignee_id', 'status']);
            $table->index(['user_id', 'group_id', 'status']);
        });

        // Backfill existing tasks cleanly without losing data
        DB::table('tasks')->where('completed', true)->update(['status' => 'done']);
        DB::table('tasks')->where('completed', false)->update(['status' => 'todo']);
    }

    public function down(): void
    {
        Schema::table('tasks', function (Blueprint $table) {
            $table->dropIndex(['group_id', 'status', 'position']);
            $table->dropIndex(['assignee_id', 'status']);
            $table->dropIndex(['user_id', 'group_id', 'status']);
            $table->dropForeign(['group_id']);
            $table->dropForeign(['assignee_id']);
            $table->dropColumn([
                'group_id',
                'assignee_id',
                'status',
                'position',
                'task_number',
                'start_date',
                'estimated_minutes',
            ]);
        });
    }
};
