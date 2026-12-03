<?php

namespace App\Enums;

enum VisitStatus: string
{
    case Pending = 'pending';
    case Approved = 'approved';
    case Rescheduled = 'rescheduled';
    case Rejected = 'rejected';
    case Completed = 'completed';
}
