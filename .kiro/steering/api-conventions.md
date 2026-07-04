---
inclusion: always
---

# API Conventions (Laravel Backend)

## Route registration

All routes live in `backend/routes/api.php` under the single `auth:sanctum` + `guest.write` middleware group. Never create separate route files.

```php
// Standard resource
Route::apiResource('widgets', WidgetController::class);

// Extra actions on a resource
Route::post('/widgets/{widget}/activate', [WidgetController::class, 'activate']);

// Finance/admin-only routes — add role middleware inline
Route::get('/widgets/report', [WidgetController::class, 'report'])
    ->middleware('role:super_admin,head_pastor,finance_staff');
```

## Controller structure

- Thin controllers — no business logic beyond query building.
- Return `JsonResponse` on every public method.
- Authorize via Policy (`$this->authorize`) for CRUD; use `role:` middleware for route-level gates.
- Form validation lives in a `app/Http/Requests/WidgetRequest.php` — never call `$request->validate()` in store/update.

```php
public function index(Request $request): JsonResponse
{
    $this->authorize('viewAny', Widget::class);
    $perPage = min($request->integer('per_page', 50), 200);
    $page = Widget::latest()->paginate($perPage);
    return response()->json([
        'data' => $page->getCollection(),
        'meta' => [
            'current_page' => $page->currentPage(),
            'last_page'    => $page->lastPage(),
            'total'        => $page->total(),
        ],
    ]);
}

public function store(WidgetRequest $request): JsonResponse
{
    $this->authorize('create', Widget::class);
    $widget = Widget::create($request->validated());
    return response()->json($widget, 201);
}

public function destroy(Widget $widget): JsonResponse
{
    $this->authorize('delete', $widget);
    $widget->delete();
    return response()->json(['message' => 'Widget deleted']);
}
```

## Pagination shape

Every paginated list returns exactly this shape — the frontend `PaginatedResponse<T>` interface depends on it:

```json
{
  "data": [...],
  "meta": { "current_page": 1, "last_page": 3, "total": 72 }
}
```

Never use Laravel's default `paginate()->toJson()` directly — it produces a different envelope.

## Validation errors

Laravel's 422 validation responses are consumed by `parseValidationErrors()` in `frontend/src/lib/ui.tsx`. Return standard Laravel validation errors — do not reshape them.

## Query parameters (index endpoints)

Support these standard params where relevant:

| Param | Type | Notes |
|---|---|---|
| `search` | string | `LIKE %value%` on name/email/phone |
| `per_page` | int | Default 50, max 200 |
| `status` | string | Enum filter, skip if empty string |
| `<field>` | string | Other enum filters follow same pattern |

## Models

- Use `#[Fillable([...])]` attribute (PHP 8 style already used in this project) instead of `$fillable` array.
- Dates cast via `protected function casts()` method, not `$casts` array.
- Never store computed/aggregated values in the DB — compute in the controller or a dedicated query.

## Adding a new module checklist

1. Migration + Model
2. `FormRequest` for store/update validation
3. Policy (viewAny / create / update / delete)
4. Thin controller
5. Routes added to `api.php`
6. Register Policy in `AppServiceProvider` if not auto-discovered
