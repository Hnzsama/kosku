<?php

namespace App\Http\Responses;

use App\Enums\UserRole;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Support\Facades\Auth;
use Laravel\Fortify\Contracts\LoginResponse as LoginResponseContract;
use Laravel\Fortify\Contracts\TwoFactorLoginResponse as TwoFactorLoginResponseContract;
use Symfony\Component\HttpFoundation\Response;

class LoginResponse implements LoginResponseContract, TwoFactorLoginResponseContract
{
    /**
     * Create an HTTP response that represents the object.
     */
    public function toResponse($request): Response
    {
        /** @var User|null $user */
        $user = $request->user();

        if ($user && ! $user->is_active) {
            Auth::guard('web')->logout();
            $request->session()->invalidate();
            $request->session()->regenerateToken();

            return redirect()->route('login')->withErrors([
                'email' => 'Akun Anda sedang dinonaktifkan. Silakan hubungi pengelola kos.',
            ]);
        }

        $target = match ($user?->role) {
            UserRole::Owner, UserRole::Staff => route('admin.dashboard', absolute: false),
            UserRole::Tenant => route('tenant.dashboard', absolute: false),
            default => route('home', absolute: false),
        };

        return $request->wantsJson()
            ? new JsonResponse(['two_factor' => false], 200)
            : $this->redirectIntendedOrDefault($target);
    }

    protected function redirectIntendedOrDefault(string $default): RedirectResponse
    {
        return redirect()->intended($default);
    }
}
