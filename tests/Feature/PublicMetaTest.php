<?php

test('public pages include favicon, manifest, and opengraph meta tags', function (string $uri) {
    $response = $this->get($uri);

    $response->assertOk()
        ->assertSee('rel="icon" type="image/png" href="/favicon-96x96.png"', false)
        ->assertSee('rel="icon" type="image/svg+xml" href="/favicon.svg"', false)
        ->assertSee('rel="shortcut icon" href="/favicon.ico"', false)
        ->assertSee('rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png"', false)
        ->assertSee('rel="manifest" href="/site.webmanifest"', false)
        ->assertSee('name="robots" content="index, follow"', false)
        ->assertSee('property="og:type" content="website"', false)
        ->assertSee('property="og:title"', false)
        ->assertSee('property="og:description"', false)
        ->assertSee('property="og:image"', false)
        ->assertSee('web-app-manifest-512x512.png', false)
        ->assertSee('name="twitter:card" content="summary"', false);
})->with([
    'home' => '/',
    'login' => '/login',
    'forgot-password' => '/forgot-password',
]);
