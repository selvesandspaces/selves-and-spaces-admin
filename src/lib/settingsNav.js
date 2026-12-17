import { UserCog, ShieldCheck, Users, Receipt } from 'lucide-react';

// The Settings hub is a grid of category cards; each link opens its own page.
// `keywords` only feed the hub's search box.
export const SETTINGS_SECTIONS = [
  {
    id: 'general',
    title: 'General',
    icon: UserCog,
    links: [
      { href: '/settings/profile', area: 'profile', label: 'Profile', description: 'Your name, phone and address', keywords: 'personal account details contact' },
      { href: '/settings/email', area: 'email', label: 'Email', description: 'The address you sign in with', keywords: 'login sign in address change' },
    ],
  },
  {
    id: 'security',
    title: 'Security Control',
    icon: ShieldCheck,
    links: [
      { href: '/settings/audit-log', area: 'audit', label: 'Audit Log', description: 'Who did what, and when', keywords: 'history activity log trail changes' },
      { href: '/settings/password', area: 'password', label: 'Password', description: 'Change your password', keywords: 'security credentials reset change' },
    ],
  },
  {
    id: 'people',
    title: 'User Management',
    icon: Users,
    links: [
      { href: '/settings/staff', area: 'staff', label: 'Staff', description: 'Invite staff, change roles and manage profiles', keywords: 'therapists coordinators managers team supervisor caseload invite role deactivate reactivate access' },
    ],
  },
  {
    id: 'billing',
    title: 'Billing',
    icon: Receipt,
    links: [
      { href: '/settings/services', area: 'servicesManage', label: 'Services', description: 'Session types, durations and prices', keywords: 'catalogue pricing fees sessions therapy rates billing' },
    ],
  },
];
