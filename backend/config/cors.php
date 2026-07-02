<?php

return [

    'paths' => ['api/*', 'sanctum/csrf-cookie'],

    'allowed_methods' => ['*'],

    /*
     * Local dev origins are always allowed.
     * In production, set FRONTEND_URL on Railway to your exact Vercel URL,
     * e.g. FRONTEND_URL=https://church-portal.vercel.app
     */
    'allowed_origins' => array_filter([
        'http://localhost:5173',
        'http://127.0.0.1:5173',
        env('FRONTEND_URL'),
    ]),

    // Allow all Vercel preview deployment URLs automatically
    'allowed_origins_patterns' => [
        'https://.*\.vercel\.app',
    ],

    'allowed_headers' => ['*'],

    'exposed_headers' => [],

    'max_age' => 0,

    'supports_credentials' => true,

];
