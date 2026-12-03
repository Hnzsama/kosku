import { Link, usePage } from '@inertiajs/react';
import {
    BarChart3,
    BedDouble,
    BellRing,
    CalendarClock,
    FileSignature,
    Layers,
    LayoutGrid,
    LockKeyhole,
    Megaphone,
    Receipt,
    Settings,
    ShieldCheck,
    Users,
    Wallet,
    Wrench,
} from 'lucide-react';
import AppLogo from '@/components/app-logo';
import { NavMain } from '@/components/nav-main';
import { NavUser } from '@/components/nav-user';
import {
    Sidebar,
    SidebarContent,
    SidebarFooter,
    SidebarHeader,
    SidebarMenu,
    SidebarMenuButton,
    SidebarMenuItem,
} from '@/components/ui/sidebar';
import { dashboard as adminDashboard } from '@/routes/admin';
import { index as announcementsIndex } from '@/routes/admin/announcements';
import { index as expensesIndex } from '@/routes/admin/expenses';
import { index as invoicesIndex } from '@/routes/admin/invoices';
import { index as leasesIndex } from '@/routes/admin/leases';
import { index as notificationsIndex } from '@/routes/admin/notifications';
import { cashFlow as reportsCashFlow } from '@/routes/admin/reports';
import { index as rolesIndex } from '@/routes/admin/roles';
import { index as roomTypesIndex } from '@/routes/admin/room-types';
import { index as roomsIndex } from '@/routes/admin/rooms';
import { index as settingsIndex } from '@/routes/admin/settings';
import { index as staffIndex } from '@/routes/admin/staff';
import { index as tenantsIndex } from '@/routes/admin/tenants';
import { index as ticketsIndex } from '@/routes/admin/tickets';
import { index as visitsIndex } from '@/routes/admin/visits';
import { dashboard as tenantDashboard } from '@/routes/tenant';
import type { Auth, NavItem } from '@/types';

export function AppSidebar() {
    const { auth } = usePage<{ auth: Auth }>().props;
    const role = auth?.user?.role;
    const isTenant = role === 'tenant';
    const isOwner = role === 'owner';
    const permissions = auth?.permissions ?? [];
    const can = (permission: string) => isOwner || permissions.includes(permission);
    const homeRoute = isTenant ? tenantDashboard() : adminDashboard();

    const tenantNavItems: NavItem[] = [
        {
            title: 'Beranda Penghuni',
            href: tenantDashboard(),
            icon: LayoutGrid,
        },
    ];

    const primaryNavItems: NavItem[] = [
        {
            title: 'Dashboard',
            href: adminDashboard(),
            icon: LayoutGrid,
        },
    ];

    const roomAndTenantItems: NavItem[] = [
        ...(can('room-types.view')
            ? [
                  {
                      title: 'Tipe Kamar',
                      href: roomTypesIndex(),
                      icon: Layers,
                  },
              ]
            : []),
        ...(can('rooms.view')
            ? [
                  {
                      title: 'Unit Kamar',
                      href: roomsIndex(),
                      icon: BedDouble,
                  },
              ]
            : []),
        ...(can('tenants.view')
            ? [
                  {
                      title: 'Penghuni',
                      href: tenantsIndex(),
                      icon: Users,
                  },
              ]
            : []),
        ...(can('leases.view')
            ? [
                  {
                      title: 'Kontrak & Sewa',
                      href: leasesIndex(),
                      icon: FileSignature,
                  },
                  {
                      title: 'Jadwal Kunjungan',
                      href: visitsIndex(),
                      icon: CalendarClock,
                  },
              ]
            : []),
    ];

    const financeAndOpsItems: NavItem[] = [
        ...(can('invoices.view')
            ? [
                  {
                      title: 'Tagihan & Bayar',
                      href: invoicesIndex(),
                      icon: Receipt,
                  },
              ]
            : []),
        ...(can('expenses.view')
            ? [
                  {
                      title: 'Pengeluaran',
                      href: expensesIndex(),
                      icon: Wallet,
                  },
              ]
            : []),
        ...(can('tickets.view')
            ? [
                  {
                      title: 'Tiket Komplain',
                      href: ticketsIndex(),
                      icon: Wrench,
                  },
              ]
            : []),
        ...(can('announcements.view')
            ? [
                  {
                      title: 'Pengumuman',
                      href: announcementsIndex(),
                      icon: Megaphone,
                  },
              ]
            : []),
        ...(can('notifications.view')
            ? [
                  {
                      title: 'Log Notifikasi',
                      href: notificationsIndex(),
                      icon: BellRing,
                  },
              ]
            : []),
        ...(!isOwner && can('reports.cash-flow')
            ? [
                  {
                      title: 'Laporan Arus Kas',
                      href: reportsCashFlow(),
                      icon: BarChart3,
                  },
              ]
            : []),
    ];

    const ownerOnlyItems: NavItem[] = [
        {
            title: 'Laporan Arus Kas',
            href: reportsCashFlow(),
            icon: BarChart3,
        },
        {
            title: 'Manajemen Staff',
            href: staffIndex(),
            icon: ShieldCheck,
        },
        {
            title: 'Batasan Role',
            href: rolesIndex(),
            icon: LockKeyhole,
        },
        {
            title: 'Pengaturan Kos',
            href: settingsIndex(),
            icon: Settings,
        },
    ];

    return (
        <Sidebar collapsible="icon" variant="inset">
            <SidebarHeader>
                <SidebarMenu>
                    <SidebarMenuItem>
                        <SidebarMenuButton size="lg" asChild>
                            <Link href={homeRoute} prefetch>
                                <AppLogo />
                            </Link>
                        </SidebarMenuButton>
                    </SidebarMenuItem>
                </SidebarMenu>
            </SidebarHeader>

            <SidebarContent>
                {isTenant ? (
                    <NavMain label="Portal Penghuni" items={tenantNavItems} />
                ) : (
                    <>
                        <NavMain label="Utama" items={primaryNavItems} />
                        {roomAndTenantItems.length > 0 && (
                            <NavMain
                                label="Kamar & Penghuni"
                                items={roomAndTenantItems}
                            />
                        )}
                        {financeAndOpsItems.length > 0 && (
                            <NavMain
                                label="Keuangan & Operasional"
                                items={financeAndOpsItems}
                            />
                        )}
                        {isOwner && (
                            <NavMain
                                label="Administrasi Owner"
                                items={ownerOnlyItems}
                            />
                        )}
                    </>
                )}
            </SidebarContent>

            <SidebarFooter>
                <NavUser />
            </SidebarFooter>
        </Sidebar>
    );
}
