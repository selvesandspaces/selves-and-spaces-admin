'use client';

import Link from 'next/link';
import { motion } from 'framer-motion';
import { MapPin, Phone, Mail, Cake, Pencil, UsersRound } from 'lucide-react';
import Avatar from '@/components/ui/Avatar';
import Badge from '@/components/ui/Badge';
import { formatDate } from '@/lib/utils';
import { can, allowedPathways } from '@/lib/access';
import ClientAssignments from './ClientAssignments';
import ClientTabs from '@/components/clinical/ClientTabs';
import NewCaseButton from '@/components/cases/NewCaseButton';

const STATUS_BADGE = { active: 'active', inactive: 'inactive', on_hold: 'on_hold', discharged: 'discharged' };
const CASELOAD = { adult: 'Adult', adolescent: 'Adolescent', group: 'Group', individual: 'Individual' };

function InfoRow({ icon: Icon, label, value }) {
  if (!value) return null; // hide empty fields instead of showing blanks
  return (
    <div className="flex items-center gap-3">
      <div className="w-11 h-11 bg-lilac-soft rounded-lg flex items-center justify-center flex-shrink-0">
        <Icon className="w-[18px] h-[18px] text-plum-muted" />
      </div>
      <div className="min-w-0">
        <p className="t-label">{label}</p>
        <p className="text-sm text-ink break-words whitespace-pre-line">{value}</p>
      </div>
    </div>
  );
}

function Card({ title, children, empty, action }) {
  return (
    <section className="bg-white rounded-xl border border-lilac/30 p-6 space-y-4">
      <div className="flex items-center justify-between gap-3">
        <h3 className="t-card-title">{title}</h3>
        {action}
      </div>
      {children || <p className="text-plum-muted">{empty}</p>}
    </section>
  );
}

// A titled block inside the Client information card.
function Section({ title, children, empty }) {
  return (
    <div className="space-y-3 pt-4 first:pt-0 [&:not(:first-child)]:border-t border-lilac/30">
      <h4 className="text-xs font-semibold text-plum-muted uppercase tracking-wider">{title}</h4>
      {children || <p className="text-plum-muted">{empty}</p>}
    </div>
  );
}

// `tabs`/`activeTab`/`panel`: the tab bar and the server-rendered panel for any tab except Overview.
export default function ClientDetail({ client, assignments, therapists, user, tabs, activeTab = 'overview', panel, casesSection, backLink }) {
  const showClinical = can(user.roles, 'clinical');
  const hasContact = client.email || client.phone || client.address;
  const hasBackup = client.backupName || client.backupPhone || client.backupRelationship;

  return (
    <motion.div
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.25, ease: 'easeOut' }}
      className="flex-1 overflow-y-auto"
    >
      <div className="max-w-6xl mx-auto w-full text-sm">
        {backLink && <div className="px-4 sm:px-8 pt-6">{backLink}</div>}
        <div className="px-4 sm:px-8 pt-6 flex items-center gap-5">
          <Avatar name={client.name} size="xl" />
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-3 flex-wrap">
              <h2 className="t-page-title">{client.name}</h2>
              <Badge status={STATUS_BADGE[client.status]} />
            </div>
            <p className="t-page-sub">
              {CASELOAD[client.caseloadType] ? `${CASELOAD[client.caseloadType]} caseload · ` : ''}
              Client since {formatDate(client.createdAt)}
            </p>
          </div>
          {can(user.roles, 'casesOpen') && <NewCaseButton contactId={client.id} variant="primary" size="md" pathways={allowedPathways(user.roles)} />}
        </div>

        <ClientTabs tabs={tabs} active={activeTab}>
          {activeTab !== 'overview' ? (
            <div className="px-4 sm:px-8 py-6">{panel}</div>
          ) : (
            <div className="px-4 sm:px-8 py-6 grid grid-cols-1 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)] gap-6 items-start">
              <div className="space-y-6">
                {casesSection && <Card title="Cases">{casesSection}</Card>}

                {(showClinical || client.presentingConcerns) && (
                  <Card title="Presenting concerns" empty="None recorded.">
                    {client.presentingConcerns && <p className="text-ink whitespace-pre-line">{client.presentingConcerns}</p>}
                    {client.assessmentProvided && (
                      <p className="text-xs text-brand font-medium">Assessment recommendations provided</p>
                    )}
                  </Card>
                )}

                {showClinical && (
                  <Card title="Clinician recommendations" empty="No recommendations on file.">
                    {client.clinicianRecommendations && <p className="text-ink whitespace-pre-line">{client.clinicianRecommendations}</p>}
                  </Card>
                )}
              </div>

              <div className="space-y-6">
                <Card title="Client information"
                  action={(
                    <Link href={`/clients/${client.id}/edit`} aria-label="Edit client information" title="Edit"
                      className="shrink-0 p-2.5 rounded-lg border border-lilac/50 text-plum-muted hover:text-ink hover:bg-lilac-soft/60 transition-colors">
                      <Pencil className="w-4 h-4" />
                    </Link>
                  )}>
                  <div className="space-y-4">
                    <Section title="Contact" empty="No contact details.">
                      {hasContact && (
                        <div className="space-y-3">
                          <InfoRow icon={Mail} label="Email" value={client.email} />
                          <InfoRow icon={Phone} label="Phone" value={client.phone} />
                          <InfoRow icon={MapPin} label="Address" value={client.address} />
                        </div>
                      )}
                    </Section>
                    <Section title="Personal" empty="No personal details.">
                      {client.dateOfBirth && (
                        <InfoRow icon={Cake} label="Date of birth"
                          value={`${formatDate(client.dateOfBirth)}${client.age != null ? ` (${client.age} years)` : ''}`} />
                      )}
                    </Section>
                    <Section title="Backup contact" empty="No backup contact on file.">
                      {hasBackup && (
                        <div className="space-y-3">
                          <InfoRow icon={UsersRound} label="Name" value={client.backupName} />
                          <InfoRow icon={Phone} label="Phone" value={client.backupPhone} />
                          <InfoRow icon={UsersRound} label="Relationship" value={client.backupRelationship} />
                        </div>
                      )}
                    </Section>
                  </div>
                </Card>

                <Card title="Therapist">
                  {!assignments.some((a) => a.status === 'active') && (
                    <p role="note" className="text-sm text-plum-muted bg-lilac-soft/60 rounded-lg px-3 py-2">Assign a therapist before booking.</p>
                  )}
                  <ClientAssignments contactId={client.id} assignments={assignments} therapists={therapists} currentUserId={user.id} />
                </Card>
              </div>
            </div>
          )}
        </ClientTabs>
      </div>
    </motion.div>
  );
}
