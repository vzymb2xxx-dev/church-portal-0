---
name: localize-seed-data-faker-locale-gap
description: Localize Laravel seed data (names, phones, currency) to a target locale — handle Faker locales that lack a Person provider by inlining name pools and deriving emails from generated names.
source: auto-skill
extracted_at: '2026-06-27T13:54:46.683Z'
---

# Localize Seed Data: Faker Locale Person-Provider Gap

Setting `APP_FAKER_LOCALE=en_PH` (or any non-en_US locale) does **not** produce localized names unless that locale ships a `Person` provider. Many Faker locales only include Address + PhoneNumber, so `fake()->name()` and `fake()->lastName()` silently fall back to `en_US` — your seed data gets American names despite the locale change.

## When to apply

Localizing seed data to a specific country/locale (Filipino names + PHP currency, etc.) in a Laravel app. The trap: you set the Faker locale, re-seed, and the addresses/phones look right but the **names are still American**.

## Step 1 — Audit which Faker providers exist for the target locale

Before relying on the locale, check what's actually shipped:

```bash
# Windows
dir /b vendor/fakerphp/faker/src/Faker/Provider/en_PH
# Unix
ls vendor/fakerphp/faker/src/Faker/Provider/en_PH
```

If you see only `Address.php` and `PhoneNumber.php` (no `Person.php`), then `fake()->name()` and `fake()->lastName()` fall back to `en_US`. You must supply your own name pools.

## Step 2 — Set the locale (for Address + PhoneNumber providers that DO exist)

```env
# .env
APP_FAKER_LOCALE=en_PH
```

```php
// config/app.php — update the fallback default too
'faker_locale' => env('APP_FAKER_LOCALE', 'en_PH'),
```

This gives you localized street addresses, cities/provinces/barangays, and phone number formats from the locale's providers.

## Step 3 — Inline name pools in the factory (when Person provider is missing)

In the model factory, replace `fake()->name()` with inline first/last name arrays:

```php
public function definition(): array
{
    // ponytail: en_PH Faker lacks a Person provider — inline name pools
    // instead of a custom provider class. Upgrade path: publish en_PH/Person.php.
    $firstNames = [
        'Juan', 'Maria', 'Jose', 'Pedro', 'Ana', 'Rosa', 'Carlos', 'Lourdes',
        'Francisco', 'Teresa', 'Manuel', 'Imelda', 'Ramon', 'Cristina', 'Eduardo',
        'Grace', 'Faith', 'Joy', 'Mark', 'John', 'Mary', 'James', 'Anne', 'Paul',
        // ... ~40 names total for variety
    ];
    $lastNames = [
        'Reyes', 'Cruz', 'Santos', 'Garcia', 'Torres', 'Lim', 'Flores', 'Gonzales',
        'Ramos', 'Mendoza', 'Castillo', 'Aguilar', 'Bautista', 'Domingo', 'Fernandez',
        'Villanueva', 'Aquino', 'Navarro', 'Mercado', 'Del Rosario', 'De Guzman',
        // ... ~40 names total for variety
    ];

    $firstName = fake()->randomElement($firstNames);
    $lastName = fake()->randomElement($lastNames);
    $name = $firstName.' '.$lastName;

    // Derive email from the name — safeEmail() also uses Person → falls back to en_US
    $email = null;
    if (fake()->boolean(70)) {
        $handle = fake()->randomElement([
            strtolower($firstName).'.'.strtolower(str_replace(' ', '', $lastName)),
            strtolower($firstName[0]).strtolower($lastName),
            strtolower($firstName).fake()->numberBetween(1, 99),
        ]);
        $email = $handle.'@'.fake()->randomElement(['gmail.com', 'yahoo.com', 'outlook.com']);
    }

    return [
        'name' => $name,
        'email' => $email,
        // ...
    ];
}
```

**Why derive email from name:** `fake()->safeEmail()` uses the Person provider, which falls back to `en_US`. Without the override, you get names like "Danilo Mendoza" paired with email "hortiz@example.net" — a jarring mismatch. Deriving the email handle from the generated name keeps them consistent.

## Step 4 — Fix phone format in the factory

Even if the locale's PhoneNumber provider exists, the factory may have a hardcoded format. Override to the locale's mobile format:

```php
// PH mobile: 09XXXXXXXXX (11 digits)
'phone' => fake()->numerify('09#########'),
```

## Step 5 — Fix any seeder code that calls fake()->lastName() or fake()->name()

Grep the seeders for Faker name calls — these also fall back to en_US when the Person provider is missing:

```bash
grep -rn "fake()->lastName\|fake()->name\|fake()->firstName" database/seeders/
```

Common case: household or group names built from `fake()->lastName()`. Replace by deriving the name from an already-created member:

```php
// BEFORE — uses en_US lastName fallback
'name' => fake()->lastName().' Household',

// AFTER — derive from the member's actual surname
$parts = explode(' ', $chunk->first()->name, 2);
$surname = $parts[1] ?? $parts[0];
'name' => $surname.' Household',
```

## Step 6 — Change the default currency (multiple locations!)

The default currency is typically hardcoded in **three** places that must all be updated together:

1. **Migration seed** — the `settings` table insert:

```php
// database/migrations/..._create_settings_table.php
['key' => 'default_currency', 'value' => 'PHP', ...]
```

2. **DatabaseSeeder** — sets the setting at the end of seeding:

```php
\App\Models\Setting::set('default_currency', 'PHP');
```

3. **SettingsController reset** — the "factory reset" endpoint that wipes data:

```php
Setting::set('default_currency', 'PHP');
// and in the response array:
'default_currency' => 'PHP',
```

Grep to find all of them:

```bash
grep -rn "default_currency.*USD\|'USD'" database/ app/Http/Controllers/SettingsController.php
```

**Note:** Controller `?? 'USD'` fallbacks (e.g. `$r->currency_iso ?? 'USD'`) are runtime code defaults for corrupt/empty state — leave these as-is. They only fire if the settings table is empty, which won't happen once the migration seeds the value.

## Step 7 — Verify giving amounts are realistic for the currency

Check seed-generated amounts against the currency's scale. PHP 100–2500 is realistic for church tithes; the same range in USD would be wrong. Adjust `randomFloat` bounds in the seeder if needed:

```php
'amount' => fake()->randomFloat(2, 100, 2500),  // PHP — fine
```

## Verification

Re-seed and spot-check via tinker:

```bash
docker compose exec backend php artisan migrate:fresh --seed
docker compose exec backend php artisan tinker --execute="use App\Models\Member; use App\Models\Setting; use App\Models\GivingRecord; echo 'Names: '.Member::limit(8)->pluck('name')->implode(', ').PHP_EOL; echo 'Emails: '.Member::limit(5)->get()->map(fn(\$m)=>\$m->name.' => '.(\$m->email ?? 'null'))->implode(PHP_EOL).PHP_EOL; echo 'Currency: '.Setting::get('default_currency').PHP_EOL; echo 'Giving: '.GivingRecord::selectRaw('currency_iso, count(*) as c')->groupBy('currency_iso')->get()->map(fn(\$r)=>\$r->currency_iso.':'.\$r->c)->implode(', ').PHP_EOL;"
```

Confirm:
- Names are from the target locale's name pools (not American)
- Emails match the generated names (not random American surnames)
- `default_currency` setting returns the target ISO code
- All giving records use the target currency_iso
- Phone numbers match the target locale's mobile format
