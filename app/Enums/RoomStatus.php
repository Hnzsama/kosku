<?php

namespace App\Enums;

enum RoomStatus: string
{
    case Available = 'available';
    case Occupied = 'occupied';
    case Booked = 'booked';
    case Maintenance = 'maintenance';
}
