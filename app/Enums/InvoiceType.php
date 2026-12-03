<?php

namespace App\Enums;

enum InvoiceType: string
{
    case BookingDp = 'booking_dp';
    case MonthlyRent = 'monthly_rent';
    case ProrateRent = 'prorate_rent';
    case Deposit = 'deposit';
    case Penalty = 'penalty';
    case Other = 'other';
}
