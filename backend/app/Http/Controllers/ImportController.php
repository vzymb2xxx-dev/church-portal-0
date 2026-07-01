<?php

namespace App\Http\Controllers;

use App\Models\Budget;
use App\Models\Event;
use App\Models\Expense;
use App\Models\Fund;
use App\Models\GivingRecord;
use App\Models\Group;
use App\Models\Household;
use App\Models\Lesson;
use App\Models\Member;
use App\Models\Ministry;
use App\Models\PrayerRequest;
use App\Models\ServiceAssignment;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class ImportController extends Controller
{
    private const RESOURCES = [
        'members' => Member::class,
        'groups' => Group::class,
        'events' => Event::class,
        'giving-records' => GivingRecord::class,
        'prayer-requests' => PrayerRequest::class,
        'households' => Household::class,
        'ministries' => Ministry::class,
        'lessons' => Lesson::class,
        'funds' => Fund::class,
        'fund-transactions' => \App\Models\FundTransaction::class,
        'budgets' => Budget::class,
        'expenses' => Expense::class,
        'service-assignments' => ServiceAssignment::class,
    ];

    public function import(Request $request, string $resource): JsonResponse
    {
        if (! isset(self::RESOURCES[$resource])) {
            return response()->json(['message' => "Unknown resource: {$resource}"], 404);
        }

        $rows = $request->input('rows', []);
        if (! is_array($rows) || $rows === []) {
            return response()->json(['message' => 'rows must be a non-empty array'], 422);
        }

        $model = self::RESOURCES[$resource];
        $user = $request->user();
        $userId = $user->id;

        $imported = 0;
        $errors = [];

        foreach ($rows as $i => $row) {
            try {
                $row = $this->injectAuthFields($resource, $row, $user, $userId);
                $model::create($row);
                $imported++;
            } catch (\Throwable $e) {
                $errors[] = ['row' => $i + 1, 'error' => $e->getMessage()];
            }
        }

        return response()->json(['imported' => $imported, 'errors' => $errors]);
    }

    // ponytail: auto-inject auth-dependent fields per resource — no manual entry needed
    private function injectAuthFields(string $resource, array $row, $user, int $userId): array
    {
        if ($resource === 'events') {
            $row['created_by'] = $userId;
        }

        if ($resource === 'prayer-requests') {
            $row['created_by'] = $userId;
        }

        if ($resource === 'giving-records') {
            $row['recorded_by'] = $userId;
            $autoApprove = $user->hasAnyRole(['super_admin', 'head_pastor', 'finance_staff']);
            $row['status'] = $autoApprove ? 'approved' : 'pending';
            if ($autoApprove) {
                $row['approved_by'] = $userId;
                $row['approved_at'] = now();
            }
        }

        if ($resource === 'fund-transactions') {
            $row['recorded_by'] = $userId;
        }

        if ($resource === 'budgets') {
            $row['created_by'] = $userId;
        }

        if ($resource === 'expenses') {
            $row['recorded_by'] = $userId;
        }

        if ($resource === 'service-assignments') {
            $row['created_by'] = $userId;
        }

        return $row;
    }
}
