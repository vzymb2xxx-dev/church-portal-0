<?php

namespace Database\Factories;

use App\Models\GrowthLog;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<GrowthLog>
 */
class GrowthLogFactory extends Factory
{
    public function definition(): array
    {
        $stages = ['new', 'connected', 'growing', 'serving', 'leader_ready'];
        $oldIndex = fake()->numberBetween(0, 3);
        $newIndex = fake()->numberBetween($oldIndex + 1, 4);

        return [
            'member_id' => null,
            'old_stage' => $stages[$oldIndex],
            'new_stage' => $stages[$newIndex],
            'notes' => fake()->optional(0.6)->randomElement([
                'Completed foundation class',
                'Started attending regularly',
                'Joined a small group',
                'Volunteered for outreach event',
                'Completed leadership training',
                'Began mentoring new members',
                'Attended retreat, deepened faith',
                'Stepped into worship team',
                'Finished discipleship course',
                'Ready for leadership role',
            ]),
            'changed_by' => null,
        ];
    }
}
