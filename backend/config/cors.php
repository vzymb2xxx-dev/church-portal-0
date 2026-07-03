<?php

return [

    'paths' => ['api/*', 'sanctum/csrf-cookie'],

    'allowed_methods' => ['*'],

    /*
     * Exact allowed origin. In production, set FRONTEND_URL to your deployed URL,
     * e.g. FRONTEND_URL=https://church-portal.vercel.app
     */
    'allowed_origins' => [env('FRONTEND_URL', 'http://localhost:5173')],

    /*
     * Optional: restrict preview deployments to this project only.
     * Set VERCEL_PREVIEW_PATTERN=https://church-portal-[a-z0-9-]+\.vercel\.app
     * Unset → array_filter removes the null → no wildcard pattern active.
     */
    'allowed_origins_patterns' => array_filter([
        env('VERCEL_PREVIEW_PATTERN'),
    ]),

    'allowed_headers' => ['*'],

    'exposed_headers' => [],

    'max_age' => 0,

    'supports_credentials' => true,

];
