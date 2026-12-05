<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Item extends Model
{
    public const TYPE_LOST = 'lost';
    public const TYPE_FOUND = 'found';

    public const STATUS_OPEN = 'open';
    public const STATUS_RETURNED = 'returned';

    public const TYPES = [
        self::TYPE_LOST => 'مفقود',
        self::TYPE_FOUND => 'موجود (عُثر عليه)',
    ];

    public const CATEGORIES = [
        'electronics' => 'إلكترونيات',
        'documents' => 'وثائق وبطاقات',
        'books' => 'كتب وقرطاسية',
        'clothing' => 'ملابس وإكسسوارات',
        'keys' => 'مفاتيح',
        'bags' => 'حقائب',
        'other' => 'أخرى',
    ];

    protected $fillable = [
        'user_id', 'type', 'title', 'category', 'description', 'location',
        'event_date', 'image_path', 'status', 'returned_to', 'returned_at',
    ];

    protected function casts(): array
    {
        return [
            'event_date' => 'date',
            'returned_at' => 'datetime',
        ];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function returnedTo(): BelongsTo
    {
        return $this->belongsTo(User::class, 'returned_to');
    }

    public function claims(): HasMany
    {
        return $this->hasMany(Claim::class);
    }

    public function isOpen(): bool
    {
        return $this->status === self::STATUS_OPEN;
    }

    public function categoryLabel(): string
    {
        return self::CATEGORIES[$this->category] ?? $this->category;
    }

    public function typeLabel(): string
    {
        return self::TYPES[$this->type] ?? $this->type;
    }

    public function imageUrl(): ?string
    {
        return $this->image_path ? url('/api/media/' . basename($this->image_path)) : null;
    }

    public function scopeOpen(Builder $query): Builder
    {
        return $query->where('status', self::STATUS_OPEN);
    }

    /** بحث وفلترة حسب النوع والفئة والتاريخ والكلمة المفتاحية */
    public function scopeFilter(Builder $query, array $f): Builder
    {
        return $query
            ->when($f['type'] ?? null, fn ($q, $v) => $q->where('type', $v))
            ->when($f['category'] ?? null, fn ($q, $v) => $q->where('category', $v))
            ->when($f['from'] ?? null, fn ($q, $v) => $q->whereDate('event_date', '>=', $v))
            ->when($f['to'] ?? null, fn ($q, $v) => $q->whereDate('event_date', '<=', $v))
            ->when($f['q'] ?? null, function ($q, $v) {
                $q->where(function ($w) use ($v) {
                    $w->where('title', 'like', "%{$v}%")
                      ->orWhere('description', 'like', "%{$v}%")
                      ->orWhere('location', 'like', "%{$v}%");
                });
            });
    }

    public function toApi(): array
    {
        return [
            'id' => $this->id,
            'type' => $this->type,
            'type_label' => $this->typeLabel(),
            'title' => $this->title,
            'category' => $this->category,
            'category_label' => $this->categoryLabel(),
            'description' => $this->description,
            'location' => $this->location,
            'event_date' => $this->event_date->format('Y-m-d'),
            'image_url' => $this->imageUrl(),
            'status' => $this->status,
            'owner' => ($this->relationLoaded('user') && $this->user) ? ['id' => $this->user->id, 'name' => $this->user->name] : null,
            'pending_claims_count' => $this->pending_claims_count,
            'created_at' => $this->created_at?->toIso8601String(),
        ];
    }
}
