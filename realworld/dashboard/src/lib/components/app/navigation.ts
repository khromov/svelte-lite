import BellIcon from '@lucide/svelte/icons/bell';
import BriefcaseIcon from '@lucide/svelte/icons/briefcase';
import Building2Icon from '@lucide/svelte/icons/building-2';
import LayoutDashboardIcon from '@lucide/svelte/icons/layout-dashboard';
import PaletteIcon from '@lucide/svelte/icons/palette';
import SettingsIcon from '@lucide/svelte/icons/settings';
import SquareKanbanIcon from '@lucide/svelte/icons/square-kanban';
import UserIcon from '@lucide/svelte/icons/user';
import UsersIcon from '@lucide/svelte/icons/users';

export const mainNav = [
	{ title: 'Overview', href: '/overview', icon: LayoutDashboardIcon },
	{ title: 'Customers', href: '/customers', icon: Building2Icon },
	{ title: 'Onboarding', href: '/board', icon: SquareKanbanIcon },
	{ title: 'Settings', href: '/settings', icon: SettingsIcon }
] as const;

export const settingsNav = [
	{ title: 'Profile', href: '/settings/profile', icon: UserIcon },
	{ title: 'Workspace', href: '/settings/workspace', icon: BriefcaseIcon },
	{ title: 'Members', href: '/settings/members', icon: UsersIcon },
	{ title: 'Notifications', href: '/settings/notifications', icon: BellIcon },
	{ title: 'Appearance', href: '/settings/appearance', icon: PaletteIcon }
] as const;

export const isCurrent = (pathname: string, href: string) => pathname === href || pathname.startsWith(href + '/');
