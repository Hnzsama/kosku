<?php

namespace App\Http\Controllers;

use App\Services\RoomCatalogService;
use Inertia\Inertia;
use Inertia\Response;

class HomeController extends Controller
{
    public function __invoke(RoomCatalogService $catalog): Response
    {
        return Inertia::render('home', [
            'kos' => $catalog->kosInfo(),
            'roomTypes' => $catalog->roomTypes(),
            'rooms' => $catalog->rooms(),
            'contactPerson' => $catalog->contactPerson(),
        ]);
    }
}
