<?php

namespace App\Enums;

enum LeaseStatus: string
{
    case Booked = 'booked';
    case Active = 'active';
    case Ended = 'ended';
    case Cancelled = 'cancelled';
}
