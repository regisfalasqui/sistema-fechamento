import { createContext, useContext, useEffect, useState, useMemo } from "react";
import type { ReactNode } from "react";
import type { Session, User } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import type { Profile, ProfilePermissions } from "@/lib/auth-types";
import { ADMIN_EMAIL } from "@/lib/auth-types";
export type { Profile, ProfilePermissions };

interface AuthContextType {
  session: Session | null;
  user: User | null;
  profile: Profile | null;
  isAdmin: boolean;
  isAuthorized: boolean;
  loading: boolean;
  signOut: () => Promise<void>;
  showRain: boolean;
  triggerRain: () => void;
  stopRain: () => void;
  canView: (section: keyof ProfilePermissions) => boolean;
  canEdit: (section: keyof ProfilePermissions) => boolean;
}

const AuthContext = createContext<AuthContextType>({
  session: null,
  user: null,
  profile: null,
  isAdmin: false,
  isAuthorized: false,
  loading: true,
  signOut: async () => {},
  showRain: false,
  triggerRain: () => {},
  stopRain: () => {},
  canView: () => true,
  canEdit: () => false,
});


export const useAuth = () => useContext(AuthContext);

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const [showRain, setShowRain] = useState(false);

  const triggerRain = () => setShowRain(true);
  const stopRain = () => setShowRain(false);

  const fetchUserProfile = async (userId: string) => {
    try {
      const { data, error } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", userId)
        .single();
      
      if (!error && data) {
        setProfile(data as unknown as Profile);
      }
    } catch (err) {
      console.error("Error fetching profile:", err);
    }
  };

  useEffect(() => {
    let mounted = true;
    
    const timer = setTimeout(() => {
      if (mounted) setLoading(false);
    }, 5000);

    supabase.auth.getSession().then(({ data: { session } }) => {
      if (!mounted) return;
      setSession(session);
      setLoading(false);
      clearTimeout(timer);
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, newSession) => {
      if (!mounted) return;
      setSession(newSession);
      setLoading(false);
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
      clearTimeout(timer);
    };
  }, []);

  useEffect(() => {
    if (session?.user?.id) {
      fetchUserProfile(session.user.id);
    } else {
      setProfile(null);
    }
  }, [session?.user?.id]);

  const signOut = async () => {
    await supabase.auth.signOut();
  };

  useEffect(() => {
    if (!session) return;

    let idleTimer: any;
    const IDLE_TIMEOUT = 10 * 60 * 1000; // 10 minutes

    const resetTimer = () => {
      if (idleTimer) clearTimeout(idleTimer);
      idleTimer = setTimeout(() => {
        console.log("Sessão expirada por inatividade.");
        signOut();
      }, IDLE_TIMEOUT);
    };

    const activityEvents = ['mousedown', 'mousemove', 'keypress', 'scroll', 'touchstart'];
    activityEvents.forEach(event => window.addEventListener(event, resetTimer));
    resetTimer();

    return () => {
      if (idleTimer) clearTimeout(idleTimer);
      activityEvents.forEach(event => window.removeEventListener(event, resetTimer));
    };
  }, [session]);

  const userEmail = session?.user?.email?.toLowerCase();
  const adminEmailLower = ADMIN_EMAIL.toLowerCase();
  const isActuallyAdmin = profile?.is_admin || userEmail === adminEmailLower;

  const contextValue = useMemo(() => {
    const canView = (section: keyof ProfilePermissions) => {
      if (isActuallyAdmin) return true;
      if (!profile || !profile.permissions) return true; 
      return profile.permissions[section] === 'view' || profile.permissions[section] === 'edit';
    };

    const canEdit = (section: keyof ProfilePermissions) => {
      if (isActuallyAdmin) return true;
      if (!profile || !profile.permissions) return false;
      return profile.permissions[section] === 'edit';
    };

    return {
      session,
      user: session?.user ?? null,
      profile,
      isAdmin: isActuallyAdmin,
      isAuthorized: profile?.is_authorized || isActuallyAdmin || false,
      loading,
      signOut,
      showRain,
      triggerRain,
      stopRain,
      canView,
      canEdit
    };
  }, [session, profile, loading, showRain, isActuallyAdmin]);

  return (
    <AuthContext.Provider value={contextValue}>
      {children}
    </AuthContext.Provider>
  );
};
