import { useNavigate } from 'react-router-dom';
import ProfileForm from '../components/settings/ProfileForm.jsx';
import AppearanceSettings from '../components/settings/AppearanceSettings.jsx';
import DashboardDesignSettings from '../components/settings/DashboardDesignSettings.jsx';
import PasswordForm from '../components/settings/PasswordForm.jsx';
import AccountInfo from '../components/settings/AccountInfo.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';

function Panel({ title, description, children }) {
  return (
    <section aria-label={title} className="rounded-2xl border border-line bg-card p-5 sm:p-6">
      <h3 className="text-base font-bold text-ink">{title}</h3>
      {description && <p className="mt-0.5 text-sm text-muted">{description}</p>}
      <div className="mt-4">{children}</div>
    </section>
  );
}

export default function Settings() {
  const { user, setUser, logout } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  if (!user) return null; // happens for a moment while logging out

  const handleLogout = () => {
    logout();
    toast.info('You have been logged out.');
    navigate('/login');
  };

  return (
    <div className="grid gap-5 lg:grid-cols-2">
      <div className="space-y-5">
        <Panel title="Profile" description="How you appear to the people you work with.">
          <ProfileForm user={user} onSaved={setUser} />
        </Panel>
        <Panel title="Change password" description="Changing it logs you out on all your other devices.">
          <PasswordForm onChanged={setUser} />
        </Panel>
      </div>

      <div className="space-y-5">
        <Panel title="Appearance">
          <AppearanceSettings />
        </Panel>
        <Panel title="Dashboard Design">
          <DashboardDesignSettings />
        </Panel>
        <Panel title="Account">
          <AccountInfo user={user} onLogout={handleLogout} />
        </Panel>
      </div>
    </div>
  );
}
