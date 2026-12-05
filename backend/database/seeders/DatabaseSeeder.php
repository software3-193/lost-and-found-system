<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        User::updateOrCreate(
            ['email' => 'admin@lostfound.test'],
            [
                'name' => 'MOUMEN',
                'password' => 'Admin@12345',
                'role' => User::ROLE_ADMIN,
            ]
        );

        $this->call(DemoItemsSeeder::class);
    }
}
