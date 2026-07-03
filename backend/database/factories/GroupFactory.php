<?php

namespace Database\Factories;

use App\Models\Group;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Group>
 */
class GroupFactory extends Factory
{
    public function definition(): array
    {
        return [
            'name' => fake()->randomElement([
                'Celebration Church',
                'Hope Circle',
                'Faith Builders',
                'Light Seekers',
                'Joy Community',
                'Mercy Group',
                'Truth Walkers',
                'Peace Keepers',
                'Love in Action',
                'New Beginnings',
            ]),
            'coordinator_id' => null,
            'description' => fake()->optional(0.6)->sentence(),
        ];
    }
}
