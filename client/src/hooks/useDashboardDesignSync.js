import { useEffect, useRef } from 'react';
import { useAuth } from '../context/AuthContext.jsx';
import { useDashboardDesign } from '../context/DashboardDesignContext.jsx';
import { updatePreferences } from '../services/userApi.js';

export default function useDashboardDesignSync() {
  const { user, setUser } = useAuth();
  const { dashboardDesign, setDashboardDesign } = useDashboardDesign();

  const loadedFor = useRef(null);
  const savedDesign = useRef(null);
  const applying = useRef(null);
  const latestDesign = useRef(dashboardDesign);
  const pendingSave = useRef(Promise.resolve());
  latestDesign.current = dashboardDesign;

  useEffect(() => {
    if (!user || loadedFor.current === user.uid) return;

    loadedFor.current = user.uid;
    const savedPreference = user.preferences?.dashboardDesign;
    const preference =
      user.preferences?.dashboardDesignSet &&
      (savedPreference === 'normal' || savedPreference === 'modern')
        ? savedPreference
        : 'normal';
    savedDesign.current = preference;
    applying.current = preference;
    setDashboardDesign(preference);
  }, [user, setDashboardDesign]);

  useEffect(() => {
    if (!user || loadedFor.current !== user.uid) return;

    if (applying.current) {
      if (dashboardDesign === applying.current) applying.current = null;
      return;
    }
    if (dashboardDesign === savedDesign.current) return;

    const chosen = dashboardDesign;
    savedDesign.current = chosen;
    pendingSave.current = pendingSave.current
      .catch(() => {})
      .then(async () => {
        if (latestDesign.current !== chosen) return;
        const { data } = await updatePreferences({ dashboardDesign: chosen });
        if (latestDesign.current === chosen) setUser(data.user);
      })
      .catch(() => {
        if (savedDesign.current === chosen) savedDesign.current = null;
      });
  }, [dashboardDesign, setUser, user]);
}
