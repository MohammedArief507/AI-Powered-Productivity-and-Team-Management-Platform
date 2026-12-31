import { createContext, useContext, useMemo, useState } from 'react';

const DashboardDesignContext = createContext(null);

export function DashboardDesignProvider({ children }) {
  const [dashboardDesign, setDashboardDesign] = useState('normal');

  const value = useMemo(
    () => ({ dashboardDesign, setDashboardDesign }),
    [dashboardDesign]
  );

  return (
    <DashboardDesignContext.Provider value={value}>
      {children}
    </DashboardDesignContext.Provider>
  );
}

export const useDashboardDesign = () => useContext(DashboardDesignContext);
