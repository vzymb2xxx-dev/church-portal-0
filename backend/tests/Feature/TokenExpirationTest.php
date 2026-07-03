<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\Concerns\InteractsWithTime;
use Illuminate\Foundation\Testing\RefreshDatabase;
use PHPUnit\Framework\Attributes\Test;
use Tests\TestCase;

/**
 * Property 4: Token Expiration Enforcement
 *
 * A token at T + E + ε SHALL return HTTP 401.
 * A token at T + E - ε SHALL return HTTP 200.
 *
 * Validates: Requirements 13.3
 */
class TokenExpirationTest extends TestCase
{
    use RefreshDatabase;
    use InteractsWithTime;

    // -----------------------------------------------------------------------
    // Helpers
    // -----------------------------------------------------------------------

    /**
     * Create a user and issue a plain-text Sanctum token, then return both.
     */
    private function createUserWithToken(): array
    {
        $user  = User::factory()->create();
        $token = $user->createToken('test')->plainTextToken;

        return [$user, $token];
    }

    /**
     * Perform GET /api/user with a Bearer token header.
     */
    private function getUser(string $token): \Illuminate\Testing\TestResponse
    {
        return $this->withHeaders([
            'Authorization' => 'Bearer ' . $token,
        ])->getJson('/api/user');
    }

    // -----------------------------------------------------------------------
    // Property 4 — token at T + E + ε is rejected
    // -----------------------------------------------------------------------

    #[Test]
    public function expired_token_returns_401_after_expiration_window(): void
    {
        // Set expiration to 60 minutes
        config(['sanctum.expiration' => 60]);

        [, $token] = $this->createUserWithToken();

        // Travel 1 minute past expiry (T + 60 + 1 = T + 61)
        $this->travel(61)->minutes();

        $response = $this->getUser($token);

        $response->assertStatus(401);
    }

    // -----------------------------------------------------------------------
    // Property 4 — token at T + E - ε is accepted
    // -----------------------------------------------------------------------

    #[Test]
    public function valid_token_returns_200_before_expiration_window(): void
    {
        // Set expiration to 60 minutes
        config(['sanctum.expiration' => 60]);

        [, $token] = $this->createUserWithToken();

        // Travel to 1 minute before expiry (T + 60 - 1 = T + 59)
        $this->travel(59)->minutes();

        $response = $this->getUser($token);

        $response->assertStatus(200);
    }
}
