<?php

namespace Tests\Feature;

use App\Models\Claim;
use App\Models\Item;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class ApiTest extends TestCase
{
    use RefreshDatabase;

    private function login(string $email, string $role = 'student'): array
    {
        User::create(['name' => $email, 'email' => $email, 'password' => 'Pass@12345', 'role' => $role]);
        $r = $this->postJson('/api/login', ['email' => $email, 'password' => 'Pass@12345'])->assertOk();

        return ['Authorization' => 'Bearer ' . $r->json('token')];
    }

    private function item(User $owner): Item
    {
        return Item::create([
            'user_id' => $owner->id, 'type' => 'found', 'title' => 'محفظة', 'category' => 'documents',
            'description' => 'محفظة سوداء فيها بطاقات', 'location' => 'المكتبة',
            'event_date' => now()->subDay()->toDateString(), 'status' => 'open',
        ]);
    }

    public function test_register_login_me_logout(): void
    {
        $r = $this->postJson('/api/register', [
            'name' => 'سارة', 'email' => 's@test.com', 'password' => 'Pass@12345', 'password_confirmation' => 'Pass@12345',
        ])->assertCreated()->assertJsonPath('user.role', 'student');

        $h = ['Authorization' => 'Bearer ' . $r->json('token')];
        $this->getJson('/api/me', $h)->assertOk()->assertJsonPath('user.email', 's@test.com');
        $this->postJson('/api/logout', [], $h)->assertOk();
        $this->getJson('/api/me', $h)->assertUnauthorized();
    }

    public function test_wrong_password_is_rejected(): void
    {
        User::create(['name' => 'a', 'email' => 'a@test.com', 'password' => 'Pass@12345', 'role' => 'student']);
        $this->postJson('/api/login', ['email' => 'a@test.com', 'password' => 'bad'])->assertStatus(422)->assertJsonValidationErrors('email');
    }

    public function test_items_require_auth(): void
    {
        $this->getJson('/api/items')->assertUnauthorized();
    }

    public function test_create_and_filter_items(): void
    {
        $h = $this->login('a@test.com');
        $this->postJson('/api/items', [
            'type' => 'found', 'title' => 'مفتاح', 'category' => 'keys', 'description' => 'مفتاح عليه ميدالية حمراء',
            'location' => 'الموقف', 'event_date' => now()->toDateString(),
        ], $h)->assertCreated();

        $this->getJson('/api/items?category=keys', $h)->assertOk()->assertJsonCount(1, 'data');
        $this->getJson('/api/items?category=books', $h)->assertOk()->assertJsonCount(0, 'data');
    }

    public function test_claim_flow_and_admin_approval(): void
    {
        $owner = User::create(['name' => 'o', 'email' => 'o@test.com', 'password' => 'x12345678', 'role' => 'student']);
        $item = $this->item($owner);
        $s = $this->login('s@test.com');
        $admin = $this->login('admin@test.com', 'admin');

        $this->postJson("/api/items/{$item->id}/claims", ['proof' => 'فيها بطاقتي الجامعية وصورتي'], $s)->assertCreated();
        $this->postJson("/api/items/{$item->id}/claims", ['proof' => 'مرة ثانية لنفس الغرض'], $s)->assertStatus(422);
        $this->getJson('/api/admin/stats', $s)->assertForbidden();

        $claim = Claim::first();
        $this->getJson('/api/admin/stats', $admin)->assertOk()->assertJsonPath('stats.pending', 1);
        $this->postJson("/api/admin/claims/{$claim->id}/approve", ['admin_note' => 'تم التحقق'], $admin)->assertOk();

        $this->assertSame('returned', $item->fresh()->status);
        $this->assertSame('approved', $claim->fresh()->status);
        $this->getJson('/api/items', $s)->assertJsonCount(0, 'data');
    }

    public function test_reject_requires_reason(): void
    {
        $owner = User::create(['name' => 'o', 'email' => 'o@test.com', 'password' => 'x12345678', 'role' => 'student']);
        $item = $this->item($owner);
        $s = $this->login('s@test.com');
        $admin = $this->login('admin@test.com', 'admin');
        $this->postJson("/api/items/{$item->id}/claims", ['proof' => 'إثبات كافٍ للطلب'], $s)->assertCreated();
        $id = Claim::first()->id;

        $this->postJson("/api/admin/claims/{$id}/reject", ['admin_note' => ''], $admin)->assertStatus(422);
        $this->postJson("/api/admin/claims/{$id}/reject", ['admin_note' => 'الوصف لا يطابق'], $admin)->assertOk();
        $this->assertSame('open', $item->fresh()->status);
    }
}
