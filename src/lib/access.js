// Who may use which part of the app. Pure data and helpers, safe for the proxy, server and client.
// The backend enforces the same rules on every request; this decides what the UI offers.

export const STAFF_ROLES = ['admin', 'coordinator', 'consultant', 'specialist', 'fellow'];
// Roles that treat clients. Specialists and fellows do therapy only; a consultant also does consultations
// (with prescriptions) and assessments, and is who assessments are billed under.
export const CLINICIAN_ROLES = ['consultant', 'specialist', 'fellow'];

export const ROLE_LABELS = {
  admin: 'Selves and Spaces Admin',
  coordinator: 'Selves and Spaces Coordinator',
  consultant: 'Selves and Spaces Consultant',
  specialist: 'Selves and Spaces Specialist',
  fellow: 'Selves and Spaces Fellow',
};

const ALL = STAFF_ROLES;
const ADMIN = ['admin'];
const OPS = ['admin', 'coordinator'];
const CLINICAL = ['admin', ...CLINICIAN_ROLES];
const CONSULTANTS = ['admin', 'consultant']; // consultations, prescriptions, billing assessments

export const AREAS = {
  dashboard: ALL,
  clients: ALL,
  tasks: ALL, // everyone records their own tasks; only the admin assigns them to others
  profile: ALL,
  email: ALL,
  leads: OPS,
  assignments: OPS, // assign/end a therapist, list therapists
  cases: ALL, // read; therapists only receive their own cases from the API
  casesOpen: [...OPS, ...CLINICIAN_ROLES], // open a case (coordinators, admin and every clinician)
  casesManage: OPS, // confirm the next step, choose the assessment coordinator
  clinical: CLINICAL, // clinician recommendations
  consultations: CONSULTANTS, // specialists and fellows do therapy only
  assessments: CLINICAL, // handled by any clinician; billed under a consultant or the admin
  prescriptions: CONSULTANTS, // only the admin and consultants see or write prescriptions
  calendar: ALL,
  appointments: ALL,
  invoices: [...CLINICAL, 'coordinator'], // a coordinator bills services against a case, never clinical records
  invoicesSettle: ALL, // mark paid / waive: every staff role (a clinician only reaches invoices issued under them)
  services: ALL, // read the service catalogue
  servicesManage: ADMIN,
  reports: ADMIN,
  orders: ADMIN,
  products: ADMIN,
  staff: ADMIN,
  audit: ADMIN,
  password: ALL, // every staff account changes its own password (POST /users/me/password)
};

// True for a consultant, specialist or fellow (not the admin): someone who only sees their own clients.
export function isClinician(roles = []) {
  return roles.some((r) => CLINICIAN_ROLES.includes(r));
}

// Pathways a person may open a case on: everything for the admin, coordinators and consultants; specialists
// and fellows only therapy (API rule).
export function allowedPathways(roles = []) {
  return roles.some((r) => ['admin', 'coordinator', 'consultant'].includes(r)) ? null : ['therapy']; // null = all
}

export function isStaff(roles = []) {
  return roles.some((r) => STAFF_ROLES.includes(r));
}

export function can(roles = [], area) {
  const allowed = AREAS[area];
  return !!allowed && roles.some((r) => allowed.includes(r));
}

// The most privileged staff role, for display.
export function primaryRole(roles = []) {
  return STAFF_ROLES.find((r) => roles.includes(r)) ?? null;
}
