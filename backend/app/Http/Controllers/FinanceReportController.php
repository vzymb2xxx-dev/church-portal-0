<?php

namespace App\Http\Controllers;

use App\Models\Budget;
use App\Models\Expense;
use App\Models\Fund;
use App\Models\FundTransaction;
use App\Models\GivingRecord;
use App\Models\Setting;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class FinanceReportController extends Controller
{
    public function summary(Request $request): JsonResponse
    {
        $from = $request->input('from', now()->startOfYear()->toDateString());
        $to = $request->input('to', now()->toDateString());
        $currency = Setting::get('default_currency', 'USD');

        // Income: giving records by type
        $givingByType = GivingRecord::where('status', 'approved')
            ->whereBetween('given_at', [$from, $to])
            ->selectRaw('type, currency_iso, sum(amount) as total')
            ->groupBy('type', 'currency_iso')
            ->get();

        // Fund contributions vs withdrawals
        $funds = Fund::with(['transactions' => function ($q) use ($from, $to) {
            $q->whereBetween('transaction_date', [$from, $to]);
        }])->get()->map(fn (Fund $f) => [
            'id' => $f->id,
            'name' => $f->name,
            'purpose' => $f->purpose,
            'currency_iso' => $f->currency_iso,
            'contributions' => (float) $f->transactions->where('type', 'contribution')->sum(fn (FundTransaction $t) => (float) $t->amount),
            'withdrawals' => (float) $f->transactions->where('type', 'withdrawal')->sum(fn (FundTransaction $t) => (float) $t->amount),
            'balance' => (float) $f->transactions->where('type', 'contribution')->sum(fn (FundTransaction $t) => (float) $t->amount)
                - (float) $f->transactions->where('type', 'withdrawal')->sum(fn (FundTransaction $t) => (float) $t->amount),
        ]);

        // Budget utilization
        $budgets = Budget::with(['expenses' => function ($q) use ($from, $to) {
            $q->whereBetween('expense_date', [$from, $to]);
        }])->get()->map(fn (Budget $b) => [
            'id' => $b->id,
            'name' => $b->name,
            'department' => $b->department,
            'period' => $b->period,
            'allocated' => (float) $b->allocated_amount,
            'spent' => (float) $b->expenses->sum(fn (Expense $e) => (float) $e->amount),
            'remaining' => (float) ($b->allocated_amount - $b->expenses->sum(fn (Expense $e) => (float) $e->amount)),
        ]);

        // Expenses by category
        $expensesByCategory = Expense::whereBetween('expense_date', [$from, $to])
            ->selectRaw('category, currency_iso, sum(amount) as total')
            ->groupBy('category', 'currency_iso')
            ->get();

        // Monthly income vs expense
        $monthlyIncome = GivingRecord::where('status', 'approved')
            ->whereBetween('given_at', [$from, $to])
            ->selectRaw("DATE_FORMAT(given_at, '%Y-%m') as month, sum(amount) as total")
            ->groupBy('month')
            ->orderBy('month')
            ->pluck('total', 'month');

        $monthlyExpenses = Expense::whereBetween('expense_date', [$from, $to])
            ->selectRaw("DATE_FORMAT(expense_date, '%Y-%m') as month, sum(amount) as total")
            ->groupBy('month')
            ->orderBy('month')
            ->pluck('total', 'month');

        $months = collect(range(0, 11))->map(fn ($i) => now()->subMonths(11 - $i)->format('Y-m'));
        $monthlyTrend = $months->mapWithKeys(fn ($m) => [
            $m => [
                'income' => (float) ($monthlyIncome[$m] ?? 0),
                'expenses' => (float) ($monthlyExpenses[$m] ?? 0),
            ],
        ])->toArray();

        return response()->json([
            'period' => ['from' => $from, 'to' => $to],
            'default_currency' => $currency,
            'giving_by_type' => $givingByType,
            'funds' => $funds,
            'budgets' => $budgets,
            'expenses_by_category' => $expensesByCategory,
            'monthly_trend' => $monthlyTrend,
        ]);
    }
}
