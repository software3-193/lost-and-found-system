<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Claim;
use App\Models\Item;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\Rule;

class ItemController extends Controller
{
    public function index(Request $request)
    {
        $filters = $request->validate([
            'type' => ['nullable', Rule::in(array_keys(Item::TYPES))],
            'category' => ['nullable', Rule::in(array_keys(Item::CATEGORIES))],
            'from' => ['nullable', 'date'],
            'to' => ['nullable', 'date', 'after_or_equal:from'],
            'q' => ['nullable', 'string', 'max:100'],
        ], ['to.after_or_equal' => 'تاريخ النهاية يجب أن يكون بعد تاريخ البداية.']);

        $p = Item::with('user:id,name')->open()->filter($filters)
            ->orderByDesc('event_date')->orderByDesc('id')->paginate(9);

        return [
            'data' => collect($p->items())->map->toApi()->values(),
            'meta' => ['current_page' => $p->currentPage(), 'last_page' => $p->lastPage(), 'total' => $p->total()],
        ];
    }

    public function store(Request $request)
    {
        $data = $request->validate([
            'type' => ['required', Rule::in(array_keys(Item::TYPES))],
            'title' => ['required', 'string', 'max:120'],
            'category' => ['required', Rule::in(array_keys(Item::CATEGORIES))],
            'description' => ['required', 'string', 'min:10', 'max:2000'],
            'location' => ['required', 'string', 'max:150'],
            'event_date' => ['required', 'date', 'before_or_equal:today'],
            'image' => ['nullable', 'image', 'mimes:jpg,jpeg,png,webp', 'max:2048'],
        ], [
            'type.required' => 'اختر نوع الإعلان.',
            'title.required' => 'اسم الغرض مطلوب.',
            'category.required' => 'اختر الفئة.',
            'description.required' => 'الوصف مطلوب.',
            'description.min' => 'الوصف قصير جداً (10 أحرف على الأقل).',
            'location.required' => 'المكان مطلوب.',
            'event_date.required' => 'التاريخ مطلوب.',
            'event_date.before_or_equal' => 'التاريخ لا يمكن أن يكون في المستقبل.',
            'image.image' => 'الملف يجب أن يكون صورة.',
            'image.mimes' => 'الصيغ المسموحة: jpg, png, webp.',
            'image.max' => 'حجم الصورة الأقصى 2 ميغابايت.',
        ]);

        $path = $request->hasFile('image') ? $request->file('image')->store('items', 'public') : null;

        $item = Item::create([
            'user_id' => $request->user()->id,
            'type' => $data['type'],
            'title' => $data['title'],
            'category' => $data['category'],
            'description' => $data['description'],
            'location' => $data['location'],
            'event_date' => $data['event_date'],
            'image_path' => $path,
            'status' => Item::STATUS_OPEN,
        ]);

        return response()->json(['item' => $item->load('user:id,name')->toApi()], 201);
    }

    public function show(Request $request, Item $item)
    {
        $user = $request->user();
        $myClaim = Claim::where('item_id', $item->id)->where('user_id', $user->id)->first();
        $isOwner = $item->user_id === $user->id;

        return [
            'item' => $item->load('user:id,name')->toApi(),
            'my_claim' => $myClaim?->toApi(),
            'is_owner' => $isOwner,
            'can_claim' => $item->isOpen() && ! $isOwner && ! $user->isAdmin() && ! $myClaim,
            'can_delete' => $user->isAdmin() || ($isOwner && $item->isOpen()),
        ];
    }

    public function mine(Request $request)
    {
        $uid = $request->user()->id;

        $items = Item::where('user_id', $uid)
            ->withCount(['claims as pending_claims_count' => fn ($q) => $q->where('status', Claim::STATUS_PENDING)])
            ->latest()->get()->map->toApi();

        $claims = Claim::with('item:id,title,type,status,category,location,event_date,description,user_id')
            ->where('user_id', $uid)->latest()->get()->map->toApi();

        return ['items' => $items, 'claims' => $claims];
    }

    public function destroy(Request $request, Item $item)
    {
        $user = $request->user();
        abort_unless($user->isAdmin() || ($item->user_id === $user->id && $item->isOpen()), 403, 'لا يمكنك حذف هذا الإعلان.');

        if ($item->image_path) {
            Storage::disk('public')->delete($item->image_path);
        }
        $item->delete();

        return ['message' => 'تم حذف الإعلان.'];
    }
}
