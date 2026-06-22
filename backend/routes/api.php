<?php

use App\Http\Controllers\AuthController;
use App\Http\Controllers\DashboardController;
use App\Http\Controllers\EventController;
use App\Http\Controllers\GivingRecordController;
use App\Http\Controllers\GroupController;
use App\Http\Controllers\MemberController;
use App\Http\Controllers\SettingsController;
use Illuminate\Support\Facades\Route;

Route::post('/login', [AuthController::class, 'login']);

Route::middleware('auth:sanctum')->group(function () {
    Route::post('/logout', [AuthController::class, 'logout']);
    Route::get('/user', [AuthController::class, 'user']);
    Route::get('/dashboard', [DashboardController::class, 'stats']);

    Route::apiResource('members', MemberController::class);
    Route::get('/members/{member}/growth-logs', [MemberController::class, 'growthLogs']);
    Route::post('/members/{member}/growth-logs', [MemberController::class, 'storeGrowthLog']);
    Route::apiResource('groups', GroupController::class);
    Route::apiResource('events', EventController::class);
    Route::post('/events/{event}/attendance', [EventController::class, 'syncAttendance']);
    Route::apiResource('giving-records', GivingRecordController::class);

    // ponytail: settings — GET returns all, PUT batch-upserts whitelisted keys
    Route::get('/settings', [SettingsController::class, 'index']);
    Route::put('/settings', [SettingsController::class, 'update']);
    Route::post('/settings/reset-church', [SettingsController::class, 'resetChurch']);
    Route::post('/settings/load-demo-data', [SettingsController::class, 'loadDemoData']);
});
