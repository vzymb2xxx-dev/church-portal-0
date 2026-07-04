<?php

namespace Tests\Feature;

use App\Models\PrayerRequest;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use PHPUnit\Framework\Attributes\Test;
use Tests\TestCase;

/**
 * Backend feature tests for prayer request permissions.
 *
 * Validates: Requirements 1.2, 1.3, 5.1, 5.2, 6.1, 9.2, 9.5, 10.2, 10.4, 10.5, 11.2
 */
class PrayerRequestTest extends TestCase
{
    use RefreshDatabase;

    // -----------------------------------------------------------------------
    // Helpers
    // -----------------------------------------------------------------------

    private function member(): User
    {
        /** @var User $user */
        $user = User::factory()->create(['role' => 'member', 'is_active' => true]);
        return $user;
    }

    private function leader(): User
    {
        /** @var User $user */
        $user = User::factory()->create(['role' => 'head_pastor', 'is_active' => true]);
        return $user;
    }

    private function prayerRequest(array $attrs = []): PrayerRequest
    {
        return PrayerRequest::create(array_merge([
            'created_by'  => User::factory()->create()->id,
            'title'       => 'Test Prayer',
            'description' => 'Please pray.',
            'category'    => 'health',
            'visibility'  => 'church_members',
            'status'      => 'active',
            'anonymous'   => false,
        ], $attrs));
    }

    // -----------------------------------------------------------------------
    // Requirement 1.2 — Member cannot see leaders_only requests
    // -----------------------------------------------------------------------

    #[Test]
    public function member_cannot_see_leaders_only_requests_in_index(): void
    {
        $member = $this->member();

        $visible = $this->prayerRequest(['visibility' => 'church_members', 'title' => 'Visible']);
        $hidden  = $this->prayerRequest(['visibility' => 'leaders_only',  'title' => 'Hidden']);

        $response = $this->actingAs($member, 'sanctum')
            ->getJson('/api/prayer-requests');

        $response->assertOk();

        $titles = collect($response->json('data'))->pluck('title')->all();
        $this->assertContains('Visible', $titles);
        $this->assertNotContains('Hidden', $titles);
    }

    // -----------------------------------------------------------------------
    // Requirement 1.3 — Leader can see leaders_only requests
    // -----------------------------------------------------------------------

    #[Test]
    public function leader_can_see_leaders_only_requests_in_index(): void
    {
        $leader = $this->leader();

        $this->prayerRequest(['visibility' => 'church_members', 'title' => 'Public']);
        $this->prayerRequest(['visibility' => 'leaders_only',  'title' => 'Private']);

        $response = $this->actingAs($leader, 'sanctum')
            ->getJson('/api/prayer-requests');

        $response->assertOk();

        $titles = collect($response->json('data'))->pluck('title')->all();
        $this->assertContains('Public', $titles);
        $this->assertContains('Private', $titles);
    }

    // -----------------------------------------------------------------------
    // Requirement 9.5 — Member submitting visibility=leaders_only → 422
    // -----------------------------------------------------------------------

    #[Test]
    public function member_submitting_leaders_only_visibility_gets_422(): void
    {
        $member = $this->member();

        $response = $this->actingAs($member, 'sanctum')
            ->postJson('/api/prayer-requests', [
                'title'      => 'My Request',
                'category'   => 'family',
                'visibility' => 'leaders_only',
            ]);

        $response->assertStatus(422)
            ->assertJsonPath('errors.visibility.0', fn($v) => filled($v));
    }

    // -----------------------------------------------------------------------
    // Requirement 10.4 — Non-owner non-leader PUT → 403
    // -----------------------------------------------------------------------

    #[Test]
    public function non_owner_non_leader_update_returns_403(): void
    {
        $stranger = $this->member();
        $pr = $this->prayerRequest(); // owned by a different user

        $response = $this->actingAs($stranger, 'sanctum')
            ->putJson("/api/prayer-requests/{$pr->id}", ['title' => 'Hacked']);

        $response->assertStatus(403);
    }

    // -----------------------------------------------------------------------
    // Requirement 10.5 — Non-owner non-leader DELETE → 403
    // -----------------------------------------------------------------------

    #[Test]
    public function non_owner_non_leader_delete_returns_403(): void
    {
        $stranger = $this->member();
        $pr = $this->prayerRequest();

        $response = $this->actingAs($stranger, 'sanctum')
            ->deleteJson("/api/prayer-requests/{$pr->id}");

        $response->assertStatus(403);
    }

    // -----------------------------------------------------------------------
    // Requirement 5.1 — Owner can PUT own request → 200
    // -----------------------------------------------------------------------

    #[Test]
    public function owner_can_update_own_request(): void
    {
        $owner = $this->member();
        $pr = $this->prayerRequest(['created_by' => $owner->id]);

        $response = $this->actingAs($owner, 'sanctum')
            ->putJson("/api/prayer-requests/{$pr->id}", ['title' => 'Updated Title']);

        $response->assertOk()
            ->assertJsonPath('title', 'Updated Title');
    }

    // -----------------------------------------------------------------------
    // Requirement 6.1 — Owner can DELETE own request → 200
    // -----------------------------------------------------------------------

    #[Test]
    public function owner_can_delete_own_request(): void
    {
        $owner = $this->member();
        $pr = $this->prayerRequest(['created_by' => $owner->id]);

        $response = $this->actingAs($owner, 'sanctum')
            ->deleteJson("/api/prayer-requests/{$pr->id}");

        $response->assertOk();
        $this->assertDatabaseMissing('prayer_requests', ['id' => $pr->id]);
    }

    // -----------------------------------------------------------------------
    // Requirement 5.1 — Leader can PUT any request → 200
    // -----------------------------------------------------------------------

    #[Test]
    public function leader_can_update_any_request(): void
    {
        $leader = $this->leader();
        $pr = $this->prayerRequest(); // owned by someone else

        $response = $this->actingAs($leader, 'sanctum')
            ->putJson("/api/prayer-requests/{$pr->id}", ['title' => 'Leader Updated']);

        $response->assertOk()
            ->assertJsonPath('title', 'Leader Updated');
    }

    // -----------------------------------------------------------------------
    // Requirement 6.1 — Leader can DELETE any request → 200
    // -----------------------------------------------------------------------

    #[Test]
    public function leader_can_delete_any_request(): void
    {
        $leader = $this->leader();
        $pr = $this->prayerRequest();

        $response = $this->actingAs($leader, 'sanctum')
            ->deleteJson("/api/prayer-requests/{$pr->id}");

        $response->assertOk();
        $this->assertDatabaseMissing('prayer_requests', ['id' => $pr->id]);
    }

    // -----------------------------------------------------------------------
    // Requirement 11.2 — Dashboard stats includes active_prayer_requests key
    // -----------------------------------------------------------------------

    #[Test]
    public function dashboard_stats_includes_active_prayer_requests_key(): void
    {
        $leader = $this->leader();

        $this->prayerRequest(['status' => 'active']);
        $this->prayerRequest(['status' => 'active']);
        $this->prayerRequest(['status' => 'closed']);

        $response = $this->actingAs($leader, 'sanctum')
            ->getJson('/api/dashboard');

        $response->assertOk()
            ->assertJsonStructure(['active_prayer_requests']);

        $this->assertEquals(2, $response->json('active_prayer_requests'));
    }
}
