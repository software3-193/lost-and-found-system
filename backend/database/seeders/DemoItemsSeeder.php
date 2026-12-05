<?php

namespace Database\Seeders;

use App\Models\Item;
use App\Models\User;
use Illuminate\Database\Seeder;

/**
 * بيانات تجريبية فقط للتجربة المحلية:
 *   php artisan db:seed --class=DemoItemsSeeder
 * (لا يغيّر DatabaseSeeder الأصلي)
 */
class DemoItemsSeeder extends Seeder
{
    public function run(): void
    {
        $student = User::updateOrCreate(
            ['email' => 'student@lostfound.test'],
            ['name' => 'طالب تجريبي', 'password' => 'Student@12345', 'role' => User::ROLE_STUDENT]
        );

        $rows = [
            ['found', 'محفظة جلدية سوداء', 'documents', 'محفظة فيها بطاقات، وجدتها قرب المكتبة.', 'المكتبة المركزية', 2],
            ['lost', 'سماعات لاسلكية بيضاء', 'electronics', 'علبة بيضاء مع خدش على الغطاء.', 'مبنى الهندسة', 4],
            ['found', 'مفتاح سيارة مع ميدالية حمراء', 'keys', 'مفتاح عليه ميدالية على شكل قلب.', 'موقف السيارات', 1],
            ['found', 'كتاب رياضيات 2', 'books', 'عليه اسم مكتوب بقلم رصاص في الصفحة الأولى.', 'القاعة 204', 6],
            ['lost', 'حقيبة ظهر زرقاء', 'bags', 'حقيبة فيها دفاتر ولابتوب.', 'الكافتيريا', 3],
        ];

        foreach ($rows as [$type, $title, $category, $desc, $location, $daysAgo]) {
            Item::firstOrCreate(
                ['title' => $title, 'user_id' => $student->id],
                [
                    'type' => $type,
                    'category' => $category,
                    'description' => $desc,
                    'location' => $location,
                    'event_date' => now()->subDays($daysAgo)->toDateString(),
                    'status' => Item::STATUS_OPEN,
                ]
            );
        }
    }
}
