<?php

namespace App\Enums;

enum AnnouncementAudience: string
{
    case All = 'all';
    case Floor = 'floor';
    case SpecificRooms = 'specific_rooms';
}
