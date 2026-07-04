<?php
// Quick test: what does request()->path() return for /api/prayer-requests?
require __DIR__ . '/vendor/autoload.php';
$app = require __DIR__ . '/bootstrap/app.php';
$app->make(\Illuminate\Contracts\Http\Kernel::class);

$req = \Illuminate\Http\Request::create('/api/prayer-requests', 'POST');
echo "path(): " . $req->path() . "\n";
echo "is('api/prayer-requests'): " . ($req->is('api/prayer-requests') ? 'YES' : 'NO') . "\n";
echo "is('api/*'): " . ($req->is('api/*') ? 'YES' : 'NO') . "\n";
