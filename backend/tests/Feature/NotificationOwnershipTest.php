<?php

namespace Tests\Feature;

use App\Models\Notification;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use PHPUnit\Framework\Attributes\Test;
use Tests\TestCase;

/**
 * Property 1: Notification Ownership Isolation
 *
 * For any authenticated user A and notification belonging to user B (A ≠ B),
 * any read or delete attempt SHALL return HTTP 404.
 *
 * Validates: Requirements 3.1, 3.2, 3.3, 3.4
 */
class NotificationOwnershipTest extends TestCase
{
    use RefreshDatabase;

    // -----------------------------------------------------------------------
    // Helpers
    // -----------------------------------------------------------------------

    private function createUserWithNotification(): array
    {
        $user = User::factory()->create();
        $notification = Notification::create([
            'user_id' => $user->id,
            'type'    => 'test',
            'title'   => 'Test Notification',
            'body'    => 'This is a test notification.',
        ]);

        return [$user, $notification];
    }

    // -----------------------------------------------------------------------
    // Isolation tests — user A cannot act on user B's notification
    // -----------------------------------------------------------------------

    #[Test]
    public function markAsRead_returns_404_when_notification_belongs_to_other_user(): void
    {
        /** @var User $userA */
        $userA = User::factory()->create();
        [, $notificationB] = $this->createUserWithNotification(); // belongs to user B

        $response = $this->actingAs($userA)
            ->patchJson("/api/notifications/{$notificationB->id}/read");

        $response->assertStatus(404);
    }

    #[Test]
    public function destroy_returns_404_when_notification_belongs_to_other_user(): void
    {
        /** @var User $userA */
        $userA = User::factory()->create();
        [, $notificationB] = $this->createUserWithNotification(); // belongs to user B

        $response = $this->actingAs($userA)
            ->deleteJson("/api/notifications/{$notificationB->id}");

        $response->assertStatus(404);
    }

    #[Test]
    public function no_operation_leaks_existence_of_other_users_notification(): void
    {
        /** @var User $userA */
        $userA = User::factory()->create();
        [, $notificationB] = $this->createUserWithNotification();

        // Confirm the notification really exists in the DB
        $this->assertDatabaseHas('notifications', ['id' => $notificationB->id]);

        // Both endpoints must return 404 — not 403, which would confirm existence
        $this->actingAs($userA)
            ->patchJson("/api/notifications/{$notificationB->id}/read")
            ->assertStatus(404);

        $this->actingAs($userA)
            ->deleteJson("/api/notifications/{$notificationB->id}")
            ->assertStatus(404);
    }

    // -----------------------------------------------------------------------
    // Positive tests — owner can act on their own notification
    // -----------------------------------------------------------------------

    #[Test]
    public function markAsRead_succeeds_when_owner_is_authenticated(): void
    {
        [$owner, $notification] = $this->createUserWithNotification();

        $response = $this->actingAs($owner)
            ->patchJson("/api/notifications/{$notification->id}/read");

        $response->assertOk()
            ->assertJson(['read' => true]);

        $this->assertDatabaseMissing('notifications', [
            'id'      => $notification->id,
            'read_at' => null,
        ]);
    }

    #[Test]
    public function destroy_succeeds_when_owner_is_authenticated(): void
    {
        [$owner, $notification] = $this->createUserWithNotification();

        $response = $this->actingAs($owner)
            ->deleteJson("/api/notifications/{$notification->id}");

        $response->assertOk()
            ->assertJson(['message' => 'Notification deleted']);

        $this->assertDatabaseMissing('notifications', ['id' => $notification->id]);
    }
}
