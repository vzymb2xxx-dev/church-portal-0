<?php

use App\Http\Controllers\AttendanceReportController;
use App\Http\Controllers\AuthController;
use App\Http\Controllers\DashboardController;
use App\Http\Controllers\EventController;
use App\Http\Controllers\GivingRecordController;
use App\Http\Controllers\GroupController;
use App\Http\Controllers\HouseholdController;
use App\Http\Controllers\MemberController;
use App\Http\Controllers\MinistryController;
use App\Http\Controllers\PrayerRequestController;
use App\Http\Controllers\SettingsController;
use App\Http\Controllers\UserController;
use Illuminate\Support\Facades\Route;

Route::post('/login', [AuthController::class, 'login']);

Route::middleware('auth:sanctum')->group(function () {
    Route::post('/logout', [AuthController::class, 'logout']);
    Route::get('/user', [AuthController::class, 'user']);
    Route::get('/dashboard', [DashboardController::class, 'stats']);

    Route::get('/members/tree', [MemberController::class, 'tree']);
    Route::apiResource('members', MemberController::class);
    Route::get('/members/{member}/growth-logs', [MemberController::class, 'growthLogs']);
    Route::post('/members/{member}/growth-logs', [MemberController::class, 'storeGrowthLog']);
    Route::get('/members/{member}/attendance', [AttendanceReportController::class, 'memberHistory']);
    Route::apiResource('households', HouseholdController::class)->middleware('role:super_admin,head_pastor,leader');
    Route::apiResource('groups', GroupController::class);
    Route::apiResource('prayer-requests', PrayerRequestController::class)->except(['show'])
        ->middleware('role:super_admin,head_pastor,leader');
    Route::apiResource('events', EventController::class);
    Route::post('/events/{event}/attendance', [EventController::class, 'syncAttendance']);
    Route::get('/events/{event}/attendance-summary', [AttendanceReportController::class, 'eventSummary']);
    Route::get('/attendance/absent-members', [AttendanceReportController::class, 'absentMembers']);
    Route::apiResource('ministries', MinistryController::class);
    Route::post('/ministries/{ministry}/members', [MinistryController::class, 'syncMember']);
    Route::delete('/ministries/{ministry}/members', [MinistryController::class, 'removeMember']);
    Route::apiResource('giving-records', GivingRecordController::class)
        ->middleware('role:super_admin,head_pastor,finance_staff');
    Route::patch('/giving-records/{givingRecord}/approve', [GivingRecordController::class, 'approve'])
        ->middleware('role:super_admin,head_pastor,finance_staff');
    Route::patch('/giving-records/{givingRecord}/reject', [GivingRecordController::class, 'reject'])
        ->middleware('role:super_admin,head_pastor,finance_staff');
    Route::apiResource('users', UserController::class)->only(['index', 'store', 'update', 'destroy'])
        ->middleware('role:super_admin,head_pastor');

    // ponytail: settings — GET returns all, PUT batch-upserts whitelisted keys
    Route::get('/settings', [SettingsController::class, 'index']);
    Route::put('/settings', [SettingsController::class, 'update'])->middleware('role:super_admin,head_pastor');
    Route::post('/settings/reset-church', [SettingsController::class, 'resetChurch'])->middleware('role:super_admin');
    Route::post('/settings/load-demo-data', [SettingsController::class, 'loadDemoData'])->middleware('role:super_admin');
});
