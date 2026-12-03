<?php

namespace App\Enums;

enum TicketCategory: string
{
    case Plumbing = 'plumbing';
    case Electrical = 'electrical';
    case Ac = 'ac';
    case Furniture = 'furniture';
    case Cleanliness = 'cleanliness';
    case Security = 'security';
    case Other = 'other';
}
