<?php

namespace App\Enums;

enum PaymentMethod: string
{
    case Midtrans = 'midtrans';
    case Cash = 'cash';
    case BankTransfer = 'bank_transfer';
}
