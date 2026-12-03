<?php

use App\Models\Room;
use App\Models\RoomType;

test('returns a successful public tenant home response', function () {
    $type = RoomType::factory()->create();
    Room::factory()->create(['room_type_id' => $type->id]);

    $response = $this->get(route('home'));

    $response->assertOk()
        ->assertInertia(fn ($page) => $page
            ->component('home')
            ->has('kos.name')
            ->has('roomTypes', 1)
            ->has('rooms', 1)
            ->has('contactPerson.name')
        );
});
