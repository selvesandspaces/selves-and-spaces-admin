import ManagerDashboard from './ManagerDashboard';
import TherapistDashboard from './TherapistDashboard';
import { ROLE_LABELS, isClinician } from '@/lib/access';

// What managers and therapists see on the dashboard; each role's data comes from its own dashboard endpoint.
export default function StaffDashboard({ user, data, tasks = [] }) {
  const isTherapist = isClinician(user.roles);
  return (
    <div className="p-6 space-y-6 max-w-screen-xl mx-auto">
      <div>
        <h2 className="t-page-title">Dashboard</h2>
        <p className="text-sm text-plum-muted mt-0.5">
          Welcome back, {user.name}. {isTherapist ? 'Here is your day.' : `Here is how the clinic is doing (${ROLE_LABELS[user.role]} view).`}
        </p>
      </div>
      {isTherapist ? <TherapistDashboard data={data} tasks={tasks} showConsultations={user.roles.includes('consultant')} /> : <ManagerDashboard data={data} tasks={tasks} />}
    </div>
  );
}
