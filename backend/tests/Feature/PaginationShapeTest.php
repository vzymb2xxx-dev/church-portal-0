<?php

namespace Tests\Feature;

use App\Models\Fund;
use App\Models\Group;
use App\Models\Member;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use PHPUnit\Framework\Attributes\DataProvider;
use PHPUnit\Framework\Attributes\Test;
use Tests\TestCase;

/**
 * Property 3: Paginated Response Shape Invariant
 *
 * For any index endpoint and any `per_page` value supplied by the client, the
 * response SHALL contain a `data` array and a `meta` object with `current_page`,
 * `last_page`, and `total` fields, and the number of items in `data` SHALL never
 * exceed min(requested_per_page, 200).
 *
 * Validates: Requirements 10.1, 10.2, 10.3
 */
class PaginationShapeTest extends TestCase
{
    use RefreshDatabase;

    // -----------------------------------------------------------------------
    // Helpers
    // -----------------------------------------------------------------------

    /**
     * Create and return a super_admin user (has access to all index endpoints).
     */
    private function superAdmin(): User
    {
        /** @var User $user */
        $user = User::factory()->create(['role' => 'super_admin', 'is_active' => true]);

        return $user;
    }

    /**
     * Assert the response has the canonical paginated shape.
     */
    private function assertPaginatedShape(\Illuminate\Testing\TestResponse $response): void
    {
        $response->assertOk()
            ->assertJsonStructure([
                'data',
                'meta' => ['current_page', 'last_page', 'total'],
            ]);

        $json = $response->json();
        $this->assertIsArray($json['data'], '`data` must be an array');
        $this->assertIsArray($json['meta'], '`meta` must be an array');
        $this->assertArrayHasKey('current_page', $json['meta']);
        $this->assertArrayHasKey('last_page', $json['meta']);
        $this->assertArrayHasKey('total', $json['meta']);
    }

    /**
     * Seed 10 records for each endpoint under test.
     */
    private function seedRecords(): void
    {
        Member::factory()->count(10)->create();
        Group::factory()->count(10)->create();

        // Fund has no factory — create directly
        for ($i = 1; $i <= 10; $i++) {
            Fund::create([
                'name'          => "Test Fund {$i}",
                'purpose'       => 'Testing',
                'target_amount' => 1000.00,
                'currency_iso'  => 'PHP',
                'active'        => true,
            ]);
        }
    }

    // -----------------------------------------------------------------------
    // Provider: endpoint URLs for shape-only tests
    // -----------------------------------------------------------------------

    /**
     * @return array<string, array{string}>
     */
    public static function indexEndpoints(): array
    {
        return [
            '/api/members' => ['/api/members'],
            '/api/groups'  => ['/api/groups'],
            '/api/funds'   => ['/api/funds'],
        ];
    }

    // -----------------------------------------------------------------------
    // Shape tests — every index endpoint returns data + meta
    // -----------------------------------------------------------------------

    /**
     * @Validates: Requirements 10.2
     */
    #[Test]
    #[DataProvider('indexEndpoints')]
    public function index_endpoint_returns_data_array_and_meta_object(string $endpoint): void
    {
        $user = $this->superAdmin();
        $this->seedRecords();

        $response = $this->actingAs($user, 'sanctum')->getJson($endpoint);

        $this->assertPaginatedShape($response);
    }

    // -----------------------------------------------------------------------
    // per_page cap: requested 5, 10 records seeded → data.length ≤ 5
    // -----------------------------------------------------------------------

    /**
     * @Validates: Requirements 10.1, 10.3
     */
    #[Test]
    #[DataProvider('indexEndpoints')]
    public function data_length_does_not_exceed_requested_per_page_when_more_records_exist(string $endpoint): void
    {
        $user = $this->superAdmin();
        $this->seedRecords(); // 10 records per resource

        $response = $this->actingAs($user, 'sanctum')->getJson("{$endpoint}?per_page=5");

        $this->assertPaginatedShape($response);

        $data = $response->json('data');
        $this->assertCount(5, $data, "data.length must equal 5 when per_page=5 and 10 records exist");
    }

    // -----------------------------------------------------------------------
    // per_page cap: requested 999, cap is 200 → data.length ≤ 200
    // -----------------------------------------------------------------------

    /**
     * @Validates: Requirements 10.3
     */
    #[Test]
    #[DataProvider('indexEndpoints')]
    public function data_length_never_exceeds_200_even_when_per_page_is_above_cap(string $endpoint): void
    {
        $user = $this->superAdmin();
        $this->seedRecords(); // 10 records, well below the 200 cap

        $response = $this->actingAs($user, 'sanctum')->getJson("{$endpoint}?per_page=999");

        $this->assertPaginatedShape($response);

        $data = $response->json('data');
        $this->assertLessThanOrEqual(
            200,
            count($data),
            'data.length must never exceed 200 regardless of per_page value'
        );
    }

    // -----------------------------------------------------------------------
    // Default per_page: no per_page param → data.length ≤ 50
    // -----------------------------------------------------------------------

    /**
     * @Validates: Requirements 10.3
     */
    #[Test]
    #[DataProvider('indexEndpoints')]
    public function data_length_does_not_exceed_default_per_page_of_50(string $endpoint): void
    {
        $user = $this->superAdmin();
        $this->seedRecords(); // 10 records — all fit within the default 50

        $response = $this->actingAs($user, 'sanctum')->getJson($endpoint);

        $this->assertPaginatedShape($response);

        $data = $response->json('data');
        $this->assertLessThanOrEqual(
            50,
            count($data),
            'data.length must not exceed the default per_page of 50'
        );
    }

    // -----------------------------------------------------------------------
    // meta.total reflects actual record count
    // -----------------------------------------------------------------------

    /**
     * @Validates: Requirements 10.2
     */
    #[Test]
    public function meta_total_reflects_actual_member_count(): void
    {
        $user = $this->superAdmin();
        Member::factory()->count(7)->create();

        $response = $this->actingAs($user, 'sanctum')->getJson('/api/members');

        $this->assertPaginatedShape($response);
        $this->assertEquals(7, $response->json('meta.total'));
    }

    // -----------------------------------------------------------------------
    // Empty database: data is empty array, meta.total is 0
    // -----------------------------------------------------------------------

    /**
     * @Validates: Requirements 10.2
     */
    #[Test]
    #[DataProvider('indexEndpoints')]
    public function empty_database_returns_empty_data_array_with_zero_total(string $endpoint): void
    {
        $user = $this->superAdmin();
        // No records seeded

        $response = $this->actingAs($user, 'sanctum')->getJson($endpoint);

        $this->assertPaginatedShape($response);
        $this->assertCount(0, $response->json('data'));
        $this->assertEquals(0, $response->json('meta.total'));
        $this->assertEquals(1, $response->json('meta.current_page'));
    }
}
