<?php

namespace App\Http\Controllers;

use App\Http\Requests\BudgetRequest;
use App\Models\Budget;
use App\Models\Expense;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class BudgetController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $this->authorize('viewAny', Budget::class);

        $query = Budget::latest();

        if ($request->has('search') && $request->input('search') !== '') {
            $search = $request->input('search');
            $query->where(function ($q) use ($search) {
                $q->where('name', 'like', "%{$search}%")
                    ->orWhere('department', 'like', "%{$search}%")
                    ->orWhere('period', 'like', "%{$search}%");
            });
        }

        $perPage = min($request->integer('per_page', 50), 200);
        $page = $query->paginate($perPage);

        // Batch expense totals to avoid N+1
        $budgetIds = $page->getCollection()->pluck('id');
        $expenseTotals = Expense::withTrashed()->whereIn('budget_id', $budgetIds)
            ->selectRaw('budget_id, SUM(amount) as total, COUNT(*) as count')
            ->groupBy('budget_id')
            ->get()
            ->keyBy('budget_id');

        return response()->json([
            'data' => $page->getCollection()->map(fn (Budget $b) => $this->summary($b, $expenseTotals)),
            'meta' => [
                'current_page' => $page->currentPage(),
                'last_page' => $page->lastPage(),
                'total' => $page->total(),
            ],
        ]);
    }

    public function store(BudgetRequest $request): JsonResponse
    {
        $this->authorize('create', Budget::class);

        $validated = $request->validated();

        $validated['created_by'] = $request->user()->id;

        $budget = Budget::create($validated);

        return response()->json($this->summary($budget), 201);
    }

    public function show(Budget $budget): JsonResponse
    {
        $budget->load(['expenses.recorder']);

        return response()->json([
            ...$this->summary($budget),
            'expenses' => $budget->expenses->map(fn (Expense $e) => [
                'id' => $e->id,
                'description' => $e->description,
                'amount' => (float) $e->amount,
                'currency_iso' => $e->currency_iso,
                'expense_date' => $e->expense_date->toDateString(),
                'category' => $e->category,
                'notes' => $e->notes,
                'recorded_by' => $e->recorder ? ['id' => $e->recorder->id, 'name' => $e->recorder->name] : null,
            ]),
        ]);
    }

    public function update(BudgetRequest $request, Budget $budget): JsonResponse
    {
        $this->authorize('update', $budget);

        $validated = $request->validated();

        $budget->update($validated);

        return response()->json($this->summary($budget));
    }

    public function destroy(Budget $budget): JsonResponse
    {
        $this->authorize('delete', $budget);

        $budget->delete();

        return response()->json(['message' => 'Budget deleted']);
    }

    public function storeExpense(Request $request, Budget $budget): JsonResponse
    {
        $this->authorize('create', Budget::class);

        $validated = $request->validate([
            'description' => ['required', 'string', 'max:255'],
            'amount' => ['required', 'numeric', 'min:0.01'],
            'currency_iso' => ['sometimes', 'string', 'size:3'],
            'expense_date' => ['required', 'date'],
            'category' => ['nullable', 'string', 'max:255'],
            'notes' => ['nullable', 'string'],
        ]);

        $validated['recorded_by'] = $request->user()->id;

        $expense = $budget->expenses()->create($validated);
        /** @var Expense $expense */

        return response()->json([
            'id' => $expense->id,
            'description' => $expense->description,
            'amount' => (float) $expense->amount,
            'currency_iso' => $expense->currency_iso,
            'expense_date' => $expense->expense_date->toDateString(),
            'category' => $expense->category,
            'notes' => $expense->notes,
        ], 201);
    }

    public function destroyExpense(Budget $budget, Expense $expense): JsonResponse
    {
        $this->authorize('delete', $budget);

        $expense->delete();

        return response()->json(['message' => 'Expense deleted']);
    }

    private function summary(Budget $budget, $expenseTotals = null): array
    {
        if ($expenseTotals !== null && isset($expenseTotals[$budget->id])) {
            $spent = (float) $expenseTotals[$budget->id]->total;
            $count = (int) $expenseTotals[$budget->id]->count;
        } else {
            // Fallback for non-list calls (e.g., show, store, update)
            $spent = $budget->expenses()->withTrashed()->sum('amount');
            $count = $budget->expenses()->withTrashed()->count();
        }

        return [
            'id' => $budget->id,
            'name' => $budget->name,
            'department' => $budget->department,
            'period' => $budget->period,
            'allocated_amount' => (float) $budget->allocated_amount,
            'currency_iso' => $budget->currency_iso,
            'notes' => $budget->notes,
            'spent_amount' => (float) $spent,
            'remaining_amount' => (float) ($budget->allocated_amount - $spent),
            'expenses_count' => $count,
            'created_at' => $budget->created_at,
        ];
    }
}
