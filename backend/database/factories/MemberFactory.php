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
        // ponytail: en_PH Faker lacks a Person provider — inline Filipino name pools
        // instead of a custom provider class. Upgrade path: publish en_PH/Person.php.
        $firstNames = [
            'Juan', 'Maria', 'Jose', 'Pedro', 'Ana', 'Rosa', 'Carlos', 'Lourdes',
            'Francisco', 'Teresa', 'Manuel', 'Imelda', 'Ramon', 'Cristina', 'Eduardo',
            'Grace', 'Faith', 'Joy', 'Mark', 'John', 'Mary', 'James', 'Anne', 'Paul',
            'Ricardo', 'Elena', 'Fernando', 'Luzviminda', 'Roberto', 'Carmela',
            'Antonio', 'Marites', 'Domingo', 'Paz', 'Aurelio', 'Corazon',
            'Danilo', 'Rosario', 'Erlinda', 'Macario', 'Belinda',
        ];
        $lastNames = [
            'Reyes', 'Cruz', 'Santos', 'Garcia', 'Torres', 'Lim', 'Flores', 'Gonzales',
            'Ramos', 'Mendoza', 'Castillo', 'Aguilar', 'Bautista', 'Domingo', 'Fernandez',
            'Villanueva', 'Aquino', 'Navarro', 'Mercado', 'Del Rosario', 'De Guzman',
            'Lopez', 'Perez', 'San Juan', 'Soriano', 'Manalo', 'Dela Cruz', 'Bautista',
            'Cabrera', 'Pascual', 'Dimaculangan', 'Catapang', 'Hernandez', 'Marquez',
            'Rosales', 'Valdez', 'Aquino', 'Recto', 'Bonifacio', 'Mabini',
        ];

        $firstName = fake()->randomElement($firstNames);
        $lastName = fake()->randomElement($lastNames);
        $name = $firstName.' '.$lastName;

        $email = null;
        if (fake()->boolean(70)) {
            $handle = fake()->randomElement([
                strtolower($firstName).'.'.strtolower(str_replace(' ', '', $lastName)),
                strtolower($firstName[0]).strtolower($lastName),
                strtolower($firstName).fake()->numberBetween(1, 99),
            ]);
            $email = $handle.'@'.fake()->randomElement(['gmail.com', 'yahoo.com', 'outlook.com']);
        }

        $status = fake()->randomElement(['visitor', 'attendee', 'member']);
        $stage = fake()->randomElement(['new', 'connected', 'growing', 'serving', 'leader_ready']);

        return [
            'name' => $name,
            'phone' => fake()->numerify('09#########'),
            'email' => $email,
            'status' => $status,
            'group_id' => null,
            'growth_stage' => $stage,
            'notes' => fake()->optional(0.3)->sentence(),
        ];
    }
}
