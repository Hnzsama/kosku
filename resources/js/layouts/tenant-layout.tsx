import { Link, router, usePage } from '@inertiajs/react';
import {
    BedDouble,
    ChevronDown,
    Home,
    LogOut,
    Megaphone,
    Receipt,
    User,
    Wrench,
} from 'lucide-react';
import AppLogoIcon from '@/components/app-logo-icon';
import { FlashToast } from '@/components/kosku/flash-toast';
import { ThemeToggle } from '@/components/theme-toggle';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { useInitials } from '@/hooks/use-initials';
import { logout } from '@/routes';
import {
    dashboard as tenantDashboard,
    profile as tenantProfile,
} from '@/routes/tenant';
import { index as tenantAnnouncements } from '@/routes/tenant/announcements';
import { index as tenantInvoices } from '@/routes/tenant/invoices';
import { index as tenantRooms } from '@/routes/tenant/rooms';
import { index as tenantTickets } from '@/routes/tenant/tickets';
import type { Auth } from '@/types';

export default function TenantLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    const { auth, name } = usePage<{ auth: Auth; name: string }>().props;
    const { url } = usePage();
    const getInitials = useInitials();

    const permissions = auth?.permissions ?? [];
    const can = (permission: string) => permissions.includes(permission);

    const navItems = [
        {
            key: 'beranda',
            label: 'Beranda',
            href: tenantDashboard().url,
            icon: Home,
            visible: true,
            active: url === '/tenant/dashboard' || url.startsWith('/tenant/dashboard?'),
        },
        {
            key: 'kamar',
            label: 'Kamar',
            href: tenantRooms().url,
            icon: BedDouble,
            visible: true,
            active: url.startsWith('/tenant/rooms'),
        },
        {
            key: 'tagihan',
            label: 'Tagihan',
            href: tenantInvoices().url,
            icon: Receipt,
            visible: can('invoices.view'),
            active: url.startsWith('/tenant/invoices'),
        },
        {
            key: 'komplain',
            label: 'Komplain',
            href: tenantTickets().url,
            icon: Wrench,
            visible: can('tickets.view'),
            active: url.startsWith('/tenant/tickets'),
        },
        {
            key: 'pengumuman',
            label: 'Info',
            href: tenantAnnouncements().url,
            icon: Megaphone,
            visible: can('announcements.view'),
            active: url.startsWith('/tenant/announcements'),
        },
    ].filter((item) => item.visible);

    const isProfileActive = url.startsWith('/tenant/profile');

    return (
        <div className="flex min-h-screen flex-col bg-background">
            <FlashToast />

            {/* Top Header */}
            <header className="sticky top-0 z-30 border-b bg-background/95 backdrop-blur-xs">
                <div className="mx-auto flex h-16 w-full max-w-screen-2xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
                    <div className="flex items-center gap-6">
                        <Link
                            href={tenantDashboard()}
                            className="flex items-center gap-2.5"
                        >
                            <div className="flex size-9 items-center justify-center overflow-hidden rounded-lg bg-white shadow-xs ring-1 ring-border">
                                <AppLogoIcon className="size-8 object-contain" />
                            </div>
                            <div className="flex items-center gap-2">
                                <span className="text-base font-semibold tracking-tight">
                                    {name}
                                </span>
                                <Badge
                                    variant="secondary"
                                    className="hidden text-[11px] sm:inline-flex"
                                >
                                    Portal Penghuni
                                </Badge>
                            </div>
                        </Link>

                        {/* Desktop Top Navigation */}
                        <nav className="hidden items-center gap-1 md:flex">
                            {navItems.map((item) => {
                                const Icon = item.icon;
                                return (
                                    <Link
                                        key={item.key}
                                        href={item.href}
                                        className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${
                                            item.active
                                                ? 'bg-primary/10 text-primary'
                                                : 'text-muted-foreground hover:bg-accent hover:text-accent-foreground'
                                        }`}
                                    >
                                        <Icon className="size-4" />
                                        {item.label}
                                    </Link>
                                );
                            })}
                        </nav>
                    </div>

                    <div className="flex items-center gap-2">
                        <ThemeToggle />

                        <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                                <Button
                                    variant="ghost"
                                    className="flex items-center gap-2 px-2"
                                >
                                    <Avatar className="size-7">
                                        <AvatarFallback className="bg-primary/10 text-xs font-semibold text-primary">
                                            {getInitials(auth.user.name)}
                                        </AvatarFallback>
                                    </Avatar>
                                    <span className="hidden max-w-40 truncate text-sm font-medium sm:inline">
                                        {auth.user.name}
                                    </span>
                                    <ChevronDown className="size-3.5 text-muted-foreground" />
                                </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end" className="w-56">
                                <DropdownMenuLabel className="font-normal">
                                    <div className="flex flex-col gap-0.5">
                                        <span className="truncate text-sm font-medium">
                                            {auth.user.name}
                                        </span>
                                        <span className="truncate text-xs text-muted-foreground">
                                            {auth.user.email}
                                        </span>
                                    </div>
                                </DropdownMenuLabel>
                                <DropdownMenuSeparator />
                                <DropdownMenuItem asChild>
                                    <Link href={tenantProfile()}>
                                        <User className="mr-2 size-4" />
                                        Akun & Profil
                                    </Link>
                                </DropdownMenuItem>
                                <DropdownMenuSeparator />
                                <DropdownMenuItem
                                    onClick={() => router.post(logout.url())}
                                >
                                    <LogOut className="mr-2 size-4" />
                                    Keluar
                                </DropdownMenuItem>
                            </DropdownMenuContent>
                        </DropdownMenu>
                    </div>
                </div>
            </header>

            {/* Main Content */}
            <main className="mx-auto flex w-full max-w-screen-2xl flex-1 flex-col gap-6 overflow-x-hidden px-4 pt-6 pb-24 sm:px-6 md:pb-8 lg:px-8">
                {children}
            </main>

            {/* Mobile Bottom Navigation */}
            <nav
                aria-label="Navigasi Penghuni"
                className="fixed inset-x-0 bottom-0 z-40 border-t bg-background/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md md:hidden"
            >
                <div
                    className="mx-auto grid h-16 max-w-md items-center"
                    style={{
                        gridTemplateColumns: `repeat(${navItems.length + 1}, minmax(0, 1fr))`,
                    }}
                >
                    {navItems.map((item) => {
                        const Icon = item.icon;
                        return (
                            <Link
                                key={item.key}
                                href={item.href}
                                className={`flex flex-col items-center justify-center gap-1 py-1 text-[11px] font-medium transition-colors ${
                                    item.active
                                        ? 'text-primary'
                                        : 'text-muted-foreground hover:text-foreground'
                                }`}
                            >
                                <Icon className="size-5" />
                                <span>{item.label}</span>
                            </Link>
                        );
                    })}

                    <Link
                        href={tenantProfile()}
                        className={`flex flex-col items-center justify-center gap-1 py-1 text-[11px] font-medium transition-colors ${
                            isProfileActive
                                ? 'text-primary'
                                : 'text-muted-foreground hover:text-foreground'
                        }`}
                    >
                        <User className="size-5" />
                        <span>Akun</span>
                    </Link>
                </div>
            </nav>
        </div>
    );
}
