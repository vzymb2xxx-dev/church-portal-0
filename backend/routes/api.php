<?php

use App\Http\Controllers\AttendanceReportController;
use App\Http\Controllers\AuthController;
use App\Http\Controllers\AnalyticsController;
use App\Http\Controllers\BudgetController;
use App\Http\Controllers\DashboardController;
use App\Http\Controllers\DiscipleshipController;
use App\Http\Controllers\EventController;
use App\Http\Controllers\FinanceReportController;
use App\Http\Controllers\FundController;
use App\Http\Controllers\GivingRecordController;
use App\Http\Controllers\GroupController;
use App\Http\Controllers\HouseholdController;
use App\Http\Controllers\ImportController;
use App\Http\Controllers\MemberController;
use App\Http\Controllers\MemberPortalController;
use App\Http\Controllers\MinistryController;
use App\Http\Controllers\NotificationController;
use App\Http\Controllers\PrayerRequestController;
use App\Http\Controllers\ServiceAssignmentController;
use App\Http\Controllers\SettingsController;
use App\Http\Controllers\UserController;
use Illuminate\Support\Facades\Route;

Route::post('/login', [AuthController::class, 'login'])
    ->middleware('throttle:login');
Route::post('/login/guest', [AuthController::class, 'guestLogin'])
    ->middleware('throttle:login');

Route::middleware(['auth:sanctum', 'guest.write'])->group(function () {
    Route::post('/logout', [AuthController::class, 'logout']);
    Route::get('/user', [AuthController::class, 'user']);
    Route::get('/dashboard', [DashboardController::class, 'stats']);
    Route::post('/import/{resource}', [ImportController::class, 'import']);

    Route::get('/members/tree', [MemberController::class, 'tree']);
    Route::apiResource('members', MemberController::class);
    Route::get('/members/{member}/growth-logs', [MemberController::class, 'growthLogs']);
    Route::post('/members/{member}/growth-logs', [MemberController::class, 'storeGrowthLog']);
    Route::get('/members/{member}/attendance', [AttendanceReportController::class, 'memberHistory']);
    Route::apiResource('households', HouseholdController::class)->middleware('role:super_admin,head_pastor,leader');
    Route::apiResource('groups', GroupController::class);
    // store is open to all authenticated users (guests can submit prayer requests)
    // index/update/destroy are staff-only
    Route::post('/prayer-requests', [PrayerRequestController::class, 'store']);
    Route::apiResource('prayer-requests', PrayerRequestController::class)->except(['show', 'store'])
        ->middleware('role:super_admin,head_pastor,leader');
    Route::apiResource('events', EventController::class);
    Route::post('/events/{event}/attendance', [EventController::class, 'syncAttendance']);
    Route::get('/events/{event}/attendance-summary', [AttendanceReportController::class, 'eventSummary']);
    Route::get('/attendance/absent-members', [AttendanceReportController::class, 'absentMembers']);
    Route::apiResource('ministries', MinistryController::class);
    Route::post('/ministries/{ministry}/join-requests', [MinistryController::class, 'storeJoinRequest']);
    Route::post('/ministries/{ministry}/members', [MinistryController::class, 'syncMember']);
    Route::delete('/ministries/{ministry}/members', [MinistryController::class, 'removeMember']);
    Route::apiResource('discipleship/lessons', DiscipleshipController::class)->only(['index', 'store', 'update', 'destroy']);
    Route::get('/discipleship/monitoring', [DiscipleshipController::class, 'monitoring']);
    Route::post('/discipleship/lessons/{lesson}/toggle', [DiscipleshipController::class, 'toggleLesson']);
    Route::get('/discipleship/life-group-report', [DiscipleshipController::class, 'lifeGroupReport']);
    Route::get('/discipleship/kenosis-enrollment', [DiscipleshipController::class, 'kenosisEnrollment']);
    Route::apiResource('giving-records', GivingRecordController::class);
    Route::patch('/giving-records/{givingRecord}/approve', [GivingRecordController::class, 'approve']);
    Route::patch('/giving-records/{givingRecord}/reject', [GivingRecordController::class, 'reject']);

    // Phase 2 — Finance
    Route::apiResource('funds', FundController::class);
    Route::post('/funds/{fund}/transactions', [FundController::class, 'storeTransaction']);
    Route::delete('/funds/{fund}/transactions/{transaction}', [FundController::class, 'destroyTransaction']);
    Route::apiResource('budgets', BudgetController::class);
    Route::post('/budgets/{budget}/expenses', [BudgetController::class, 'storeExpense']);
    Route::delete('/budgets/{budget}/expenses/{expense}', [BudgetController::class, 'destroyExpense']);

    // Phase 2 — Volunteer scheduling
    Route::apiResource('service-assignments', ServiceAssignmentController::class);

    // Phase 3 — Notifications
    Route::get('/notifications', [NotificationController::class, 'index']);
    Route::patch('/notifications/{id}/read', [NotificationController::class, 'markAsRead']);
    Route::post('/notifications/read-all', [NotificationController::class, 'markAllRead']);
    Route::delete('/notifications/{id}', [NotificationController::class, 'destroy']);

    // Phase 3 — Finance reports
    Route::get('/finance/summary', [FinanceReportController::class, 'summary'])
        ->middleware('role:super_admin,head_pastor,finance_staff');

    // Phase 3 — Pastoral analytics
    Route::get('/analytics/pastoral', [AnalyticsController::class, 'pastoral'])
        ->middleware('role:super_admin,head_pastor,leader');

    // Phase 3 — Member portal
    Route::get('/me', [MemberPortalController::class, 'myProfile']);

    Route::apiResource('users', UserController::class)->only(['index', 'store', 'update', 'destroy']);

    // ponytail: settings — GET returns all, PUT batch-upserts whitelisted keys
    Route::get('/settings', [SettingsController::class, 'index']);
    Route::put('/settings', [SettingsController::class, 'update'])->middleware('role:super_admin,head_pastor');
    Route::post('/settings/reset-church', [SettingsController::class, 'resetChurch']);
    Route::post('/settings/load-demo-data', [SettingsController::class, 'loadDemoData']);
});
