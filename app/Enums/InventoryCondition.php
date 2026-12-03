<?php

namespace App\Enums;

enum InventoryCondition: string
{
    case Good = 'good';
    case Fair = 'fair';
    case Damaged = 'damaged';
}
