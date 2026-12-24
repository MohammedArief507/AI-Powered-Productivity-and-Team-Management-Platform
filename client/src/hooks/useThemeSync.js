import { useEffect, useRef } from 'react';
import { useAuth } from '../context/AuthContext.jsx';
import { useTheme } from '../context/ThemeContext.jsx';
import { updatePreferences } from '../services/userApi.js';

// Keeps the theme on this device and the theme saved in the user's account the same.
//   - Saved before:   the account's theme is used (so it follows you to other devices).
//   - Never saved:    this device's theme is kept and saved to the account.
//   - Changed later:  the new theme is saved to the account.
export default function useThemeSync() {
  const { user, setUser } = useAuth();
  const { theme, setTheme } = useTheme();

  const started = useRef(false);
  const savedTheme = useRef(null); // the theme the server has (null = nothing saved)
  const applying = useRef(null); // a theme just copied FROM the server, must not be saved back

  // 1. Once, when the user is known: decide which theme wins
  useEffect(() => {
    if (!user || started.current) return;
    started.current = true;

    if (user.preferences?.themeSet) {
      savedTheme.current = user.preferences.theme;
      applying.current = user.preferences.theme;
      setTheme(user.preferences.theme);
    }
  }, [user, setTheme]);

  // 2. Whenever the theme changes: save it
  useEffect(() => {
    if (!started.current) return;

    if (applying.current) {
      if (theme === applying.current) applying.current = null;
      return;
    }
    if (theme === savedTheme.current) return;

    const chosen = theme;
    savedTheme.current = chosen;
    updatePreferences({ theme: chosen })
      .then(({ data }) => setUser(data.user))
      .catch(() => {
        // Not saved (for example offline). The next change tries again.
        if (savedTheme.current === chosen) savedTheme.current = null;
      });
  }, [theme, setUser]);
}
