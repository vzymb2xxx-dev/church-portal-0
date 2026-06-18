<?php

namespace Database\Factories;

use App\Models\Member;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Member>
 */
class MemberFactory extends Factory
{
    public function definition(): array
    {
        $status = fake()->randomElement(['visitor', 'attendee', 'member']);
        $stage = fake()->randomElement(['new', 'connected', 'growing', 'serving', 'leader_ready']);

        return [
            'name' => fake()->name(),
            'phone' => fake()->numerify('##########'),
            'email' => fake()->optional(0.7)->safeEmail(),
            'status' => $status,
            'group_id' => null,
            'growth_stage' => $stage,
            'notes' => fake()->optional(0.3)->sentence(),
        ];
    }
}
