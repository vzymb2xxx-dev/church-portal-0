<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use PHPUnit\Framework\Attributes\Test;
use Tests\TestCase;

/**
 * Property 2: Security Headers Universality
 *
 * For ANY HTTP request (authenticated or not, success or error), the response
 * SHALL contain all four mandatory security headers with their specified values.
 *
 * Validates: Requirements 5.1, 5.2, 5.3, 5.4
 */
class SecurityHeadersTest extends TestCase
{
    use RefreshDatabase;

    // -----------------------------------------------------------------------
    // Helpers
    // -----------------------------------------------------------------------

    /**
     * Assert that all four mandatory security headers are present and correct.
     */
    private function assertMandatorySecurityHeaders(\Illuminate\Testing\TestResponse $response): void
    {
        $response->assertHeader('X-Content-Type-Options', 'nosniff');
        $response->assertHeader('X-Frame-Options', 'DENY');
        $response->assertHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
        $response->assertHeader('Permissions-Policy', 'geolocation=(), microphone=(), camera=()');
    }

    // -----------------------------------------------------------------------
    // Unauthenticated request — should include headers even on 401
    // -----------------------------------------------------------------------

    #[Test]
    public function unauthenticated_request_returns_401_with_all_security_headers(): void
    {
        $response = $this->getJson('/api/user');

        $response->assertStatus(401);
        $this->assertMandatorySecurityHeaders($response);
    }

    // -----------------------------------------------------------------------
    // Authenticated request — should include headers on 200
    // -----------------------------------------------------------------------

    #[Test]
    public function authenticated_request_returns_200_with_all_security_headers(): void
    {
        /** @var User $user */
        $user = User::factory()->create();

        $response = $this->actingAs($user, 'sanctum')
            ->getJson('/api/dashboard');

        $response->assertStatus(200);
        $this->assertMandatorySecurityHeaders($response);
    }

    // -----------------------------------------------------------------------
    // 404 response — should include headers even for unknown routes
    // -----------------------------------------------------------------------

    #[Test]
    public function not_found_request_returns_404_with_all_security_headers(): void
    {
        $response = $this->getJson('/api/nonexistent-route-xyz');

        $response->assertStatus(404);
        $this->assertMandatorySecurityHeaders($response);
    }
}
