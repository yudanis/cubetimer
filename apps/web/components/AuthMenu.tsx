"use client";

import { useEffect, useState } from "react";
import {
  createClient,
  type SupabaseClient,
  type User,
} from "@supabase/supabase-js";

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";
const IS_CONFIGURED = Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);

function GoogleIcon() {
  return (
    <svg
      className="googleIcon"
      viewBox="0 0 24 24"
      aria-hidden="true"
    >
      <path
        fill="#4285F4"
        d="M21.35 12.2c0-.64-.06-1.25-.17-1.84H12v3.48h5.25a4.5 4.5 0 0 1-1.95 2.95v2.45h3.16c1.85-1.7 2.89-4.21 2.89-7.04Z"
      />
      <path
        fill="#34A853"
        d="M12 21.6c2.64 0 4.86-.87 6.48-2.36l-3.16-2.45c-.88.59-2 .94-3.32.94-2.55 0-4.71-1.72-5.49-4.03H3.25v2.53A9.8 9.8 0 0 0 12 21.6Z"
      />
      <path
        fill="#FBBC05"
        d="M6.51 13.7a5.9 5.9 0 0 1 0-3.76V7.41H3.25a9.8 9.8 0 0 0 0 8.82l3.26-2.53Z"
      />
      <path
        fill="#EA4335"
        d="M12 6.25c1.44 0 2.73.5 3.75 1.47l2.81-2.81C16.85 3.4 14.64 2.4 12 2.4a9.8 9.8 0 0 0-8.75 5.01l3.26 2.53c.78-2.31 2.94-4.03 5.49-4.03Z"
      />
    </svg>
  );
}

export default function AuthMenu() {
  const [supabase, setSupabase] = useState<SupabaseClient | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(IS_CONFIGURED);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!IS_CONFIGURED) {
      return;
    }

    const client = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
        flowType: "pkce",
      },
    });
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

  if (!IS_CONFIGURED || loading) {
    return null;
  }

  const signIn = async () => {
    if (!supabase) {
      return;
    }
    setError(null);
    setLoading(true);
    const { error: signInError } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: window.location.origin,
        queryParams: { prompt: "select_account" },
      },
    });
    if (signInError) {
      setError(signInError.message);
      setLoading(false);
    }
  };

  const signOut = async () => {
    if (!supabase) {
      return;
    }
    await supabase.auth.signOut();
    setUser(null);
  };

  if (!user) {
    return (
      <div className="authArea">
        <button
          type="button"
          className="googleButton"
          onClick={signIn}
          aria-label="Sign in with Google"
        >
          <GoogleIcon />
          <span>Sign in with Google</span>
        </button>
        {error ? (
          <p className="authError" role="alert">
            {error}
          </p>
        ) : null}
      </div>
    );
  }

  const metadata = user.user_metadata as
    | {
        full_name?: string;
        name?: string;
        avatar_url?: string;
        picture?: string;
      }
    | undefined;
  const name =
    metadata?.full_name ??
    metadata?.name ??
    user.email?.split("@")[0] ??
    "Account";
  const avatar = metadata?.avatar_url ?? metadata?.picture;

  return (
    <div className="authArea">
      <details className="accountMenu">
        <summary aria-label="Account menu">
          {avatar ? (
            <img
              className="avatar"
              src={avatar}
              alt=""
              width={30}
              height={30}
              referrerPolicy="no-referrer"
            />
          ) : (
            <span className="avatar avatarFallback" aria-hidden="true">
              {name.slice(0, 1).toUpperCase()}
            </span>
          )}
          <span className="accountName">{name}</span>
        </summary>
        <div className="accountDropdown">
          {user.email ? <p className="accountEmail">{user.email}</p> : null}
          <button
            type="button"
            className="accountSignOut"
            onClick={signOut}
          >
            Sign out
          </button>
        </div>
      </details>
    </div>
  );
}
