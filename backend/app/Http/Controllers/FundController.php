<?php

namespace App\Http\Controllers;

use App\Models\Fund;
use App\Models\FundTransaction;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class FundController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $query = Fund::query();

        if ($request->has('search') && $request->input('search') !== '') {
            $query->where('name', 'like', '%'.$request->input('search').'%');
        }

        if ($request->boolean('active')) {
            $query->where('active', true);
        }

        $perPage = min($request->integer('per_page', 50), 200);
        $page = $query->paginate($perPage);

        // Batch compute contributions and withdrawals for all funds to avoid N+1
        $fundIds = $page->getCollection()->pluck('id');
        
        $contributions = FundTransaction::whereIn('fund_id', $fundIds)
            ->where('type', 'contribution')
            ->selectRaw('fund_id, SUM(amount) as total')
            ->groupBy('fund_id')
            ->pluck('total', 'fund_id');
        
        $withdrawals = FundTransaction::whereIn('fund_id', $fundIds)
            ->where('type', 'withdrawal')
            ->selectRaw('fund_id, SUM(amount) as total')
            ->groupBy('fund_id')
            ->pluck('total', 'fund_id');

        return response()->json([
            'data' => $page->getCollection()->map(fn (Fund $f) => $this->summary($f, $contributions, $withdrawals)),
            'meta' => [
                'current_page' => $page->currentPage(),
                'last_page' => $page->lastPage(),
                'total' => $page->total(),
            ],
        ]);
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'purpose' => ['required', 'string', 'max:255'],
            'target_amount' => ['nullable', 'numeric', 'min:0'],
            'currency_iso' => ['sometimes', 'string', 'size:3'],
            'active' => ['sometimes', 'boolean'],
            'notes' => ['nullable', 'string'],
        ]);

        $fund = Fund::create($validated);

        return response()->json($this->summary($fund), 201);
    }

    public function show(Fund $fund): JsonResponse
    {
        $fund->load(['transactions.member', 'transactions.recorder']);

        return response()->json([
            ...$this->summary($fund),
            'transactions' => $fund->transactions->map(fn (FundTransaction $t) => [
                'id' => $t->id,
                'type' => $t->type,
                'amount' => (float) $t->amount,
                'currency_iso' => $t->currency_iso,
                'transaction_date' => $t->transaction_date->toDateString(),
                'description' => $t->description,
                'member' => $t->member ? ['id' => $t->member->id, 'name' => $t->member->name] : null,
                'recorded_by' => $t->recorder ? ['id' => $t->recorder->id, 'name' => $t->recorder->name] : null,
            ]),
        ]);
    }

    public function update(Request $request, Fund $fund): JsonResponse
    {
        $validated = $request->validate([
            'name' => ['sometimes', 'required', 'string', 'max:255'],
            'purpose' => ['sometimes', 'required', 'string', 'max:255'],
            'target_amount' => ['nullable', 'numeric', 'min:0'],
            'currency_iso' => ['sometimes', 'string', 'size:3'],
            'active' => ['sometimes', 'boolean'],
            'notes' => ['nullable', 'string'],
        ]);

        $fund->update($validated);

        return response()->json($this->summary($fund));
    }

    public function destroy(Fund $fund): JsonResponse
    {
        $fund->delete();

        return response()->json(['message' => 'Fund deleted']);
    }

    public function storeTransaction(Request $request, Fund $fund): JsonResponse
    {
        $validated = $request->validate([
            'type' => ['required', 'string', 'in:contribution,withdrawal'],
            'amount' => ['required', 'numeric', 'min:0.01'],
            'currency_iso' => ['sometimes', 'string', 'size:3'],
            'transaction_date' => ['required', 'date'],
            'member_id' => ['nullable', 'exists:members,id'],
            'description' => ['nullable', 'string'],
        ]);

        $validated['recorded_by'] = $request->user()->id;

        $transaction = $fund->transactions()->create($validated);
        /** @var FundTransaction $transaction */

        return response()->json([
            'id' => $transaction->id,
            'type' => $transaction->type,
            'amount' => (float) $transaction->amount,
            'currency_iso' => $transaction->currency_iso,
            'transaction_date' => $transaction->transaction_date->toDateString(),
            'description' => $transaction->description,
            'member' => $transaction->member ? ['id' => $transaction->member->id, 'name' => $transaction->member->name] : null,
        ], 201);
    }

    public function destroyTransaction(Fund $fund, FundTransaction $transaction): JsonResponse
    {
        $transaction->delete();

        return response()->json(['message' => 'Transaction deleted']);
    }

    private function summary(Fund $fund, $contributions = null, $withdrawals = null): array
    {
        // Use precomputed values if provided (for batch operations), otherwise query per fund
        if ($contributions !== null && $withdrawals !== null) {
            $contributionsTotal = $contributions->get($fund->id, 0);
            $withdrawalsTotal = $withdrawals->get($fund->id, 0);
        } else {
            $contributionsTotal = $fund->transactions()->where('type', 'contribution')->sum('amount');
            $withdrawalsTotal = $fund->transactions()->where('type', 'withdrawal')->sum('amount');
        }

        return [
            'id' => $fund->id,
            'name' => $fund->name,
            'purpose' => $fund->purpose,
            'target_amount' => $fund->target_amount ? (float) $fund->target_amount : null,
            'currency_iso' => $fund->currency_iso,
            'active' => $fund->active,
            'notes' => $fund->notes,
            'total_contributions' => (float) $contributionsTotal,
            'total_withdrawals' => (float) $withdrawalsTotal,
            'current_balance' => (float) ($contributionsTotal - $withdrawalsTotal),
            'transactions_count' => $fund->transactions()->count(),
            'created_at' => $fund->created_at,
        ];
    }
}
