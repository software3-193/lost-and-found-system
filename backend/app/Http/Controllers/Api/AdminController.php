<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Claim;
use App\Models\Item;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class AdminController extends Controller
{
    private function page($p, string $key = 'data'): array
    {
        return [
            $key => collect($p->items())->map->toApi()->values(),
            'meta' => ['current_page' => $p->currentPage(), 'last_page' => $p->lastPage(), 'total' => $p->total()],
        ];
    }

    public function stats()
    {
        return [
            'stats' => [
                'pending' => Claim::where('status', Claim::STATUS_PENDING)->count(),
                'open' => Item::where('status', Item::STATUS_OPEN)->count(),
                'returned' => Item::where('status', Item::STATUS_RETURNED)->count(),
                'students' => User::where('role', User::ROLE_STUDENT)->count(),
            ],
            'pending_claims' => Claim::with(['item.user:id,name', 'user:id,name,email'])
                ->where('status', Claim::STATUS_PENDING)->oldest()->limit(10)->get()->map->toApi(),
        ];
    }

    public function claims(Request $request)
    {
        $status = $request->query('status', Claim::STATUS_PENDING);
        if ($status !== 'all' && ! array_key_exists($status, Claim::STATUSES)) {
            $status = Claim::STATUS_PENDING;
        }

        $p = Claim::with(['item.user:id,name', 'user:id,name,email'])
            ->when($status !== 'all', fn ($q) => $q->where('status', $status))
            ->latest()->paginate(10);

        return $this->page($p);
    }

    public function showClaim(Claim $claim)
    {
        return ['claim' => $claim->load(['item.user:id,name,email', 'user:id,name,email', 'reviewer:id,name'])->toApi()];
    }

    public function approve(Request $request, Claim $claim)
    {
        $data = $request->validate(['admin_note' => ['nullable', 'string', 'max:500']]);

        $done = DB::transaction(function () use ($claim, $data, $request) {
            $claim = Claim::whereKey($claim->id)->lockForUpdate()->first();
            $item = Item::whereKey($claim->item_id)->lockForUpdate()->first();

            if (! $claim->isPending() || ! $item->isOpen()) {
                return false;
            }

            $now = now();
            $claim->update([
                'status' => Claim::STATUS_APPROVED,
                'admin_note' => $data['admin_note'] ?? null,
                'reviewed_by' => $request->user()->id,
                'reviewed_at' => $now,
            ]);
            $item->update([
                'status' => Item::STATUS_RETURNED,
                'returned_to' => $claim->user_id,
                'returned_at' => $now,
            ]);
            // باقي الطلبات المعلّقة على نفس الغرض تُرفض تلقائياً
            Claim::where('item_id', $item->id)->where('id', '!=', $claim->id)
                ->where('status', Claim::STATUS_PENDING)
                ->update([
                    'status' => Claim::STATUS_REJECTED,
                    'admin_note' => 'تم تسليم الغرض لطالب آخر.',
                    'reviewed_by' => $request->user()->id,
                    'reviewed_at' => $now,
                ]);

            return true;
        });

        abort_unless($done, 422, 'هذا الطلب تمت معالجته مسبقاً.');

        return ['message' => 'تم قبول الطلب وتسجيل الغرض كمُسلَّم.'];
    }

    public function reject(Request $request, Claim $claim)
    {
        $data = $request->validate([
            'admin_note' => ['required', 'string', 'min:3', 'max:500'],
        ], ['admin_note.required' => 'اكتب سبب الرفض.', 'admin_note.min' => 'سبب الرفض قصير جداً.']);

        abort_unless($claim->isPending(), 422, 'هذا الطلب تمت معالجته مسبقاً.');

        $claim->update([
            'status' => Claim::STATUS_REJECTED,
            'admin_note' => $data['admin_note'],
            'reviewed_by' => $request->user()->id,
            'reviewed_at' => now(),
        ]);

        return ['message' => 'تم رفض الطلب.'];
    }

    public function items(Request $request)
    {
        $status = $request->query('status', 'all');
        $p = Item::with('user:id,name')
            ->when(in_array($status, [Item::STATUS_OPEN, Item::STATUS_RETURNED], true), fn ($q) => $q->where('status', $status))
            ->latest()->paginate(15);

        return $this->page($p);
    }
}
