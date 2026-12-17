// Content of the first-time tutorial. Pure data and helpers, safe for server and client.
// Each step anchors to a sidebar item through `data-tour="<area>"` (see Sidebar.jsx); `area` is also the
// key into lib/access.js, so a role only gets steps for the screens it can open.
import { can, primaryRole, ROLE_LABELS } from '@/lib/access';

// The anchor of the on/off switch itself, used by the closing step.
export const TOGGLE_ANCHOR = 'profile';

const STEPS = [
  {
    area: 'dashboard',
    title: 'Dashboard',
    body: 'Your day at a glance.',
    byRole: {
      admin: 'Right now: current assessments, sessions and bookings. Then business-wide numbers: clients, consultations, assessments, sessions, invoices, and service revenue kept apart from shop revenue. The Reports tab has service revenue per therapist for any date range, with CSV export.',
      coordinator: 'Leads, open cases (awaiting confirmation or a next step), current bookings, unpaid invoices and your tasks, plus today’s appointments and which therapists have a free slot next.',
      specialist: 'Your current assessments, sessions and bookings, notes still to write, unpaid invoices and tasks.',
      fellow: 'Your current assessments, sessions and bookings, notes still to write, unpaid invoices and tasks.',
      consultant: 'Your current assessments, sessions and bookings, upcoming consultations, assessment invoices to collect, and tasks.',
    },
  },
  {
    area: 'leads',
    title: 'Leads',
    body: 'Every enquiry starts here. Move a lead through new → contacted → in qualification → qualified, or disqualify it with a reason. When a lead is ready, press Triage: it becomes a client and a case is opened in one step.',
  },
  {
    area: 'cases',
    title: 'Cases',
    body: 'The hub of the clinic flow. Each case shows a stage tracker, the payment for each step, the next appointment, and the therapist’s recommendation. A step is paid or waived on its invoice, and the case updates by itself; until then it can’t be booked.',
    byRole: {
      admin: 'Check the Awaiting confirmation queue: confirm or decline each recommended next step, and pick the therapist when you confirm.',
      coordinator: 'Check the Awaiting confirmation queue: confirm or decline each recommended next step, and pick the therapist when you confirm.',
      specialist: 'You see only the cases of clients assigned to you, with the stage each one has reached.',
      fellow: 'You see only the cases of clients assigned to you, with the stage each one has reached.',
      consultant: 'You see only the cases of clients assigned to you, with the stage each one has reached.',
    },
  },
  {
    area: 'clients',
    title: 'Clients',
    body: 'A client’s profile, assignments and history. Assign a therapist here before anything can be booked (a consultation needs the admin or a consultant; therapy can be anyone clinical).',
    byRole: {
      admin: 'Tabs hold appointments, consultations, assessments, sessions with notes, and invoices.',
      coordinator: 'You manage profiles, assignments, appointments and invoices. Clinical records are not shown to coordinators.',
      specialist: 'Tabs hold your appointments, assessments, sessions with notes, and invoices for this client (consultations for consultants).',
      fellow: 'Tabs hold your appointments, assessments, sessions with notes, and invoices for this client (consultations for consultants).',
      consultant: 'Tabs hold your appointments, assessments, sessions with notes, and invoices for this client (consultations for consultants).',
    },
  },
  {
    area: 'calendar',
    title: 'Calendar',
    body: 'Day, week and month views. Admins and coordinators see every therapist’s schedule and can switch to My calendar; therapists see only their own. Book from a paid case with the slot picker (one client can’t be in two places at once), reschedule, confirm, complete, cancel or mark a no-show. Everyone blocks their own time under Availability, and it’s visible to all.',
  },
  {
    area: 'tasks',
    title: 'Tasks',
    body: 'Your to-do list: add a task with a due date, priority and an optional client, then mark it done. You see tasks you created or that were assigned to you.',
    byRole: {
      admin: 'Everyone’s tasks in one list. Assign a task to any staff member when you add it.',
    },
  },
  {
    area: 'orders',
    title: 'Orders',
    body: 'Shop orders and their delivery status.',
  },
  {
    area: 'products',
    title: 'Products',
    body: 'Add, edit and remove shop products, images and description sections.',
  },
  {
    area: 'invoices',
    title: 'Invoices',
    body: 'Add line items and link the invoice to a case step. Issue it and download the PDF for the client. Mark paid or Waive here, and the case is updated.',
  },
  {
    area: 'profile',
    title: 'Settings',
    body: 'Open it from your profile menu (top right). Your profile and email.',
    byRole: {
      admin: 'Your profile, email and password, plus staff and invitations, services and prices, and the audit log.',
    },
  },
];

// What each role touches, as a chain.
const FLOW = {
  admin: ['Lead', 'Triage', 'Case', 'Assign', 'Book', 'Consultation', 'Confirm next step', 'Assessment or therapy', 'Invoice'],
  coordinator: ['Lead', 'Triage', 'Case', 'Assign', 'Invoice', 'Mark paid', 'Book', 'Confirm next step'],
  specialist: ['Case', 'Book', 'Assessment or therapy', 'Invoice'],
  fellow: ['Case', 'Book', 'Assessment or therapy', 'Invoice'],
  consultant: ['Case', 'Book', 'Consultation', 'Prescription', 'Recommend next step', 'Assessment or therapy', 'Invoice'],
};

// The ordered steps for these roles: welcome, one per screen the role can open, then the closing step.
export function stepsFor(roles = []) {
  const role = primaryRole(roles);
  const label = ROLE_LABELS[role] ?? 'staff member';

  const screens = STEPS.filter((s) => can(roles, s.area)).map((s) => ({
    id: s.area,
    anchor: s.area,
    title: s.title,
    body: s.byRole?.[role] ?? s.body,
  }));

  return [
    {
      id: 'welcome',
      anchor: null,
      title: 'Welcome to Selves & Spaces',
      body: `You are signed in as ${label}. This short tour shows the screens you can use and how a client moves through the clinic. It takes about a minute, and you can skip it at any time.`,
    },
    ...screens,
    {
      id: 'flow',
      anchor: TOGGLE_ANCHOR,
      title: 'How it fits together',
      body: 'Switch Tutorial on here whenever you want to see this again.',
      flow: FLOW[role] ?? FLOW.specialist,
    },
  ];
}
