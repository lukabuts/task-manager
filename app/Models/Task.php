<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Task extends Model
{
    use HasFactory;

    public const STATUSES = ['backlog', 'todo', 'in_progress', 'in_review', 'done'];
    public const PRIORITIES = ['low', 'medium', 'high', 'urgent'];

    protected $guarded = [];

    protected $casts = [
        'completed' => 'boolean',
        'due_date' => 'datetime',
        'start_date' => 'datetime',
        'completed_at' => 'datetime',
        'position' => 'integer',
        'task_number' => 'integer',
        'estimated_minutes' => 'integer',
    ];

    protected $appends = ['code'];

    public function getCodeAttribute(): string
    {
        if ($this->group_id && $this->relationLoaded('group') && $this->group) {
            $num = $this->task_number ?: $this->id;
            return strtoupper($this->group->key) . '-' . $num;
        }
        return 'TSK-' . $this->id;
    }

    public function scopeVisibleTo(Builder $query, User $user): Builder
    {
        $groupIds = $user->groups()->pluck('groups.id');

        return $query->where(function (Builder $q) use ($user, $groupIds) {
            $q->where(function (Builder $personal) use ($user) {
                $personal->whereNull('group_id')->where('user_id', $user->id);
            });

            if ($groupIds->isNotEmpty()) {
                $q->orWhereIn('group_id', $groupIds);
            }
        });
    }

    public function scopeFilter(Builder $query, array $filters): Builder
    {
        if (isset($filters['completed']) && $filters['completed'] !== '') {
            $query->where('completed', filter_var($filters['completed'], FILTER_VALIDATE_BOOLEAN));
        }

        if (isset($filters['notCompleted']) && filter_var($filters['notCompleted'], FILTER_VALIDATE_BOOLEAN)) {
            $query->where('completed', false);
        }

        if (!empty($filters['status'])) {
            $statuses = is_array($filters['status']) ? $filters['status'] : explode(',', $filters['status']);
            $query->whereIn('status', array_intersect($statuses, self::STATUSES));
        }

        if (!empty($filters['priorities'])) {
            $priorities = is_array($filters['priorities']) ? $filters['priorities'] : explode(',', $filters['priorities']);
            $query->whereIn('priority', array_intersect($priorities, self::PRIORITIES));
        }

        if (!empty($filters['priority'])) {
            $priorities = is_array($filters['priority']) ? $filters['priority'] : explode(',', $filters['priority']);
            $query->whereIn('priority', array_intersect($priorities, self::PRIORITIES));
        }

        if (!empty($filters['group_id'])) {
            if ($filters['group_id'] === 'personal') {
                $query->whereNull('group_id');
            } else {
                $query->where('group_id', (int) $filters['group_id']);
            }
        }

        if (array_key_exists('assignee_id', $filters) && $filters['assignee_id'] !== null && $filters['assignee_id'] !== '') {
            if ($filters['assignee_id'] === 'unassigned') {
                $query->whereNull('assignee_id');
            } else {
                $query->where('assignee_id', (int) $filters['assignee_id']);
            }
        }

        if (!empty($filters['label_id'])) {
            $labelId = (int) $filters['label_id'];
            $query->whereHas('labels', fn (Builder $q) => $q->where('labels.id', $labelId));
        }

        if (!empty($filters['due'])) {
            $now = now();
            if ($filters['due'] === 'overdue') {
                $query->where('status', '!=', 'done')
                    ->whereNotNull('due_date')
                    ->where('due_date', '<', $now->startOfDay());
            } elseif ($filters['due'] === 'today') {
                $query->whereBetween('due_date', [$now->copy()->startOfDay(), $now->copy()->endOfDay()]);
            } elseif ($filters['due'] === 'week') {
                $query->whereBetween('due_date', [$now->copy()->startOfDay(), $now->copy()->addDays(7)->endOfDay()]);
            }
        }

        if (!empty($filters['from']) && !empty($filters['to'])) {
            $query->whereBetween('created_at', [$filters['from'], $filters['to']]);
        }

        if (!empty($filters['search'])) {
            $term = '%' . trim($filters['search']) . '%';
            $query->where(function (Builder $q) use ($term) {
                $q->where('name', 'LIKE', $term)
                    ->orWhere('description', 'LIKE', $term);
            });
        }

        return $query;
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function group(): BelongsTo
    {
        return $this->belongsTo(Group::class);
    }

    public function assignee(): BelongsTo
    {
        return $this->belongsTo(User::class, 'assignee_id');
    }

    public function labels(): BelongsToMany
    {
        return $this->belongsToMany(Label::class, 'label_task');
    }

    public function subtasks(): HasMany
    {
        return $this->hasMany(TaskSubtask::class)->orderBy('position')->orderBy('id');
    }

    public function comments(): HasMany
    {
        return $this->hasMany(TaskComment::class)->latest();
    }

    public function activities(): HasMany
    {
        return $this->hasMany(TaskActivity::class)->latest('created_at');
    }
}
