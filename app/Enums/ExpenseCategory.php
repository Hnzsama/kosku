<?php

namespace App\Enums;

enum ExpenseCategory: string
{
    case Electricity = 'electricity';
    case Water = 'water';
    case Internet = 'internet';
    case Salary = 'salary';
    case Maintenance = 'maintenance';
    case Cleaning = 'cleaning';
    case TaxRetribution = 'tax_retribution';
    case Other = 'other';
}
