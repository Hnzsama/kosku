<?php

namespace App\Enums;

enum PaymentStatus: string
{
    case Pending = 'pending';
    case Settlement = 'settlement';
    case Failed = 'failed';
    case Expired = 'expired';
    case Cancelled = 'cancelled';
}
