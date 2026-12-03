<?php

namespace App\Providers;

use Carbon\CarbonImmutable;
use Illuminate\Foundation\Application;
use Illuminate\Support\Facades\Date;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\URL;
use Illuminate\Support\ServiceProvider;
use Illuminate\Validation\Rules\Password;

class AppServiceProvider extends ServiceProvider
{
    /**
     * Register any application services.
     */
    public function register(): void
    {
        //
    }

    /**
     * Bootstrap any application services.
     */
    public function boot(): void
    {
        $this->configureAaPanelPublicPath();
        $this->configureDefaults();
    }

    /**
     * Point Laravel's public path to the sibling webroot when deployed on aaPanel.
     */
    protected function configureAaPanelPublicPath(): void
    {
        if (config('app.aapanel_deploy') && $this->app instanceof Application) {
            $publicPath = trim((string) config('app.aapanel_public_path', '..'), '/');
            $this->app->usePublicPath(base_path($publicPath));
        }
    }

    /**
     * Configure default behaviors for production-ready applications.
     */
    protected function configureDefaults(): void
    {
        Date::use(CarbonImmutable::class);

        DB::prohibitDestructiveCommands(
            app()->isProduction(),
        );

        if ($this->app->isProduction()) {
            URL::forceScheme('https');
        }

        Password::defaults(fn (): ?Password => app()->isProduction()
            ? Password::min(12)
                ->mixedCase()
                ->letters()
                ->numbers()
                ->symbols()
                ->uncompromised()
            : null,
        );
    }
}
