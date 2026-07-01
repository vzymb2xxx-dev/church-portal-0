<?php

namespace App\Http\Controllers;

use App\Models\Budget;
use App\Models\Expense;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class BudgetController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $query = Budget::latest();

        if ($request->has('search') && $request->input('search') !== '') {
            $search = $request->input('search');
            $query->where(function ($q) use ($search) {
                $q->where('name', 'like', "%{$search}%")
                    ->orWhere('department', 'like', "%{$search}%")
                    ->orWhere('period', 'like', "%{$search}%");
            });
        }

        return response()->json($query->get()->map(fn (Budget $b) => $this->summary($b)));
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'department' => ['nullable', 'string', 'max:255'],
            'period' => ['required', 'string', 'max:255'],
            'allocated_amount' => ['required', 'numeric', 'min:0'],
            'currency_iso' => ['sometimes', 'string', 'size:3'],
            'notes' => ['nullable', 'string'],
        ]);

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

    public function update(Request $request, Budget $budget): JsonResponse
    {
        $validated = $request->validate([
            'name' => ['sometimes', 'required', 'string', 'max:255'],
            'department' => ['nullable', 'string', 'max:255'],
            'period' => ['sometimes', 'required', 'string', 'max:255'],
            'allocated_amount' => ['sometimes', 'required', 'numeric', 'min:0'],
            'currency_iso' => ['sometimes', 'string', 'size:3'],
            'notes' => ['nullable', 'string'],
        ]);

        $budget->update($validated);

        return response()->json($this->summary($budget));
    }

    public function destroy(Budget $budget): JsonResponse
    {
        $budget->delete();

        return response()->json(['message' => 'Budget deleted']);
    }

    public function storeExpense(Request $request, Budget $budget): JsonResponse
    {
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
        $expense->delete();

        return response()->json(['message' => 'Expense deleted']);
    }

    private function summary(Budget $budget): array
    {
        $spent = $budget->expenses()->sum('amount');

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
            'expenses_count' => $budget->expenses()->count(),
            'created_at' => $budget->created_at,
        ];
    }
}
