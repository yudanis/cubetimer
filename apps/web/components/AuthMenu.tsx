"use client";

import { useState } from "react";

import { useAuth } from "./AuthProvider";

function GoogleIcon() {
  return (
    <svg className="googleIcon" viewBox="0 0 24 24" aria-hidden="true">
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
  const {
    configured,
    user,
    profile,
    profileLoading,
    loading,
    error,
    signInWithGoogle,
    signOut,
    updateVisibility,
  } = useAuth();
  const [signingIn, setSigningIn] = useState(false);

  if (!configured || loading) {
    return null;
  }

  const handleSignIn = async () => {
    setSigningIn(true);
    await signInWithGoogle();
    setSigningIn(false);
  };

  if (!user) {
    return (
      <div className="authArea">
        <button
          type="button"
          className="googleButton"
          onClick={handleSignIn}
          disabled={signingIn}
          aria-label="Sign in with Google"
        >
          <GoogleIcon />
          <span>{signingIn ? "Signing in..." : "Sign in with Google"}</span>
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
          <span
            className={`publicStatusDot${profile?.is_public ? " isPublic" : ""}`}
            title={profile?.is_public ? "Public timer" : "Private timer"}
            aria-label={profile?.is_public ? "Public timer" : "Private timer"}
          />
        </summary>
        <div className="accountDropdown">
          {user.email ? <p className="accountEmail">{user.email}</p> : null}
          <div className="accountDivider" />
          <label className="accountVisibility">
            <span className="accountVisibilityText">
              <strong>Share my timer</strong>
              <small>
                {profile?.is_public
                  ? "Visible on your public profile"
                  : "Only visible to you"}
              </small>
            </span>
            <span className="switch">
              <input
                type="checkbox"
                checked={profile?.is_public ?? false}
                onChange={(changeEvent) =>
                  void updateVisibility(changeEvent.target.checked)
                }
                disabled={profileLoading}
                aria-label="Share my timer publicly"
              />
              <span className="switchTrack" aria-hidden="true">
                <span className="switchThumb" />
              </span>
            </span>
          </label>
          <a
            className="accountLink"
            href="#community"
            onClick={(clickEvent) => {
              const menu = clickEvent.currentTarget.closest("details");
              if (menu) {
                menu.open = false;
              }
            }}
          >
            View public timers
          </a>
          <button
            type="button"
            className="accountSignOut"
            onClick={() => void signOut()}
          >
            Sign out
          </button>
        </div>
      </details>
    </div>
  );
}
