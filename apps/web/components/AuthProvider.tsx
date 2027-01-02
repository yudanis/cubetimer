"use client";

import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import type { SupabaseClient, User } from "@supabase/supabase-js";

import {
  createBrowserSupabaseClient,
  isSupabaseConfigured,
} from "../lib/supabase";

export interface UserProfile {
  id: string;
  display_name: string;
  avatar_url: string | null;
  is_public: boolean;
}

interface AuthContextValue {
  configured: boolean;
  supabase: SupabaseClient | null;
  user: User | null;
  profile: UserProfile | null;
  profileLoading: boolean;
  loading: boolean;
  error: string | null;
  signInWithGoogle: () => Promise<void>;
  signOut: () => Promise<void>;
  updateVisibility: (isPublic: boolean) => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function displayNameForUser(user: User): string {
  const metadata = user.user_metadata as
    | { full_name?: string; name?: string }
    | undefined;
  return (
    metadata?.full_name ??
    metadata?.name ??
    user.email?.split("@")[0] ??
    "CubePace user"
  );
}

function avatarForUser(user: User): string | null {
  const metadata = user.user_metadata as
    | { avatar_url?: string; picture?: string }
    | undefined;
  return metadata?.avatar_url ?? metadata?.picture ?? null;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [supabase, setSupabase] = useState<SupabaseClient | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [profileLoading, setProfileLoading] = useState(false);
  const [loading, setLoading] = useState(isSupabaseConfigured);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isSupabaseConfigured) {
      return;
    }

    const client = createBrowserSupabaseClient();
    if (!client) {
      setLoading(false);
      return;
    }
    setSupabase(client);

    let active = true;
    client.auth
      .getSession()
      .then(({ data }) => {
        if (active) {
          setUser(data.session?.user ?? null);
          setLoading(false);
        }
      })
      .catch(() => {
        if (active) {
          setLoading(false);
        }
      });

    const {
      data: { subscription },
    } = client.auth.onAuthStateChange((_event, session) => {
      if (active) {
        setUser(session?.user ?? null);
        setLoading(false);
      }
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    if (!supabase || !user) {
      setProfile(null);
      setProfileLoading(false);
      return;
    }

    let active = true;
    setProfileLoading(true);
    const loadProfile = async () => {
      const { data, error: upsertError } = await supabase
        .from("profiles")
        .upsert(
          {
            id: user.id,
            display_name: displayNameForUser(user),
            avatar_url: avatarForUser(user),
          },
          { onConflict: "id" },
        )
        .select("id,display_name,avatar_url,is_public")
        .single();

      if (!active) {
        return;
      }

      if (!upsertError && data) {
        setProfile(data as UserProfile);
      } else {
        const { data: fallback } = await supabase
          .from("profiles")
          .select("id,display_name,avatar_url,is_public")
          .eq("id", user.id)
          .maybeSingle();
        if (active) {
          setProfile((fallback as UserProfile | null) ?? null);
        }
      }
      if (active) {
        setProfileLoading(false);
      }
    };

    void loadProfile();
    return () => {
      active = false;
    };
  }, [supabase, user]);

  const updateVisibility = async (isPublic: boolean) => {
    if (!supabase || !user) {
      return;
    }

    setError(null);
    setProfileLoading(true);
    const displayName = profile?.display_name ?? displayNameForUser(user);
    const avatarUrl = profile?.avatar_url ?? avatarForUser(user);
    const { data, error: updateError } = await supabase
      .from("profiles")
      .upsert(
        {
          id: user.id,
          display_name: displayName,
          avatar_url: avatarUrl,
          is_public: isPublic,
        },
        { onConflict: "id" },
      )
      .select("id,display_name,avatar_url,is_public")
      .single();

    if (updateError) {
      setError(updateError.message);
    } else if (data) {
      setProfile(data as UserProfile);
    }
    setProfileLoading(false);
  };

  const signInWithGoogle = async () => {
    if (!supabase) {
      setError("Supabase login is not configured.");
      return;
    }
    setError(null);
    const { error: signInError } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: window.location.origin,
        queryParams: { prompt: "select_account" },
      },
    });
    if (signInError) {
      setError(signInError.message);
    }
  };

  const signOut = async () => {
    if (!supabase) {
      return;
    }
    await supabase.auth.signOut();
    setUser(null);
  };

  return (
    <AuthContext.Provider
      value={{
        configured: isSupabaseConfigured,
        supabase,
        user,
        profile,
        profileLoading,
        loading,
        error,
        signInWithGoogle,
        signOut,
        updateVisibility,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used inside AuthProvider");
  }
  return context;
}
