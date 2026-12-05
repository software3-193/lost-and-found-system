<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Claim;
use App\Models\Item;
use Illuminate\Http\Request;
use Illuminate\Validation\ValidationException;

class ClaimController extends Controller
{
    private function fail(string $msg): never
    {
        throw ValidationException::withMessages(['proof' => [$msg]]);
    }

    public function store(Request $request, Item $item)
    {
        $user = $request->user();

        if (! $item->isOpen()) $this->fail('هذا الغرض تم تسليمه بالفعل.');
        if ($item->user_id === $user->id) $this->fail('لا يمكنك تقديم طلب على إعلانك أنت.');
        if ($user->isAdmin()) $this->fail('حساب المدير لا يقدّم طلبات.');
        if (Claim::where('item_id', $item->id)->where('user_id', $user->id)->exists()) $this->fail('قدّمت طلباً على هذا الغرض مسبقاً.');

        $data = $request->validate([
            'proof' => ['required', 'string', 'min:10', 'max:1000'],
        ], [
            'proof.required' => 'اكتب ما يثبت ملكيتك للغرض.',
            'proof.min' => 'الإثبات قصير جداً (10 أحرف على الأقل).',
            'proof.max' => 'الحد الأقصى 1000 حرف.',
        ]);

        $claim = Claim::create([
            'item_id' => $item->id,
            'user_id' => $user->id,
            'proof' => $data['proof'],
            'status' => Claim::STATUS_PENDING,
        ]);

        return response()->json(['claim' => $claim->toApi(), 'message' => 'تم إرسال طلبك، سيراجعه المدير.'], 201);
    }
}
