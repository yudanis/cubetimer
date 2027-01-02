"use client";

import { useCallback, useEffect, useState } from "react";
import {
  averageOf,
  bestTimeMs,
  CUBE_EVENTS,
  cubeEventInfo,
  DEFAULT_CUBE_EVENT,
  effectiveTimeMs,
  formatTime,
  normalizeCubeEvent,
  type CubeEvent,
  type Solve,
} from "@cubetimer/shared";

import {
  cloudRowToSolve,
  type CloudSolveRow,
} from "../lib/cloudSync";
import { useAuth } from "./AuthProvider";

interface ProfileRow {
  id: string;
  display_name: string;
  avatar_url: string | null;
  is_public: boolean;
}

function formatAverage(value: number | "DNF" | null): string {
  if (value === null) {
    return "-";
  }
  if (value === "DNF") {
    return "DNF";
  }
  return formatTime(value);
}

export default function CommunityTimers() {
  const {
    configured,
    supabase,
    user,
    profile,
    loading: authLoading,
  } = useAuth();
  const [profiles, setProfiles] = useState<ProfileRow[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [selectedEvent, setSelectedEvent] =
    useState<CubeEvent>(DEFAULT_CUBE_EVENT);
  const [selectedSolves, setSelectedSolves] = useState<Solve[]>([]);
  const [loadingProfiles, setLoadingProfiles] = useState(false);
  const [loadingSolves, setLoadingSolves] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadProfiles = useCallback(async () => {
    if (!supabase || !user) {
      setProfiles([]);
      setSelectedId(null);
      setSelectedSolves([]);
      return;
    }

    setLoadingProfiles(true);
    setError(null);
    const { data, error: publicError } = await supabase
      .from("profiles")
      .select("id,display_name,avatar_url,is_public")
      .eq("is_public", true)
      .order("display_name", { ascending: true });

    if (publicError) {
      setError(publicError.message);
    } else {
      setProfiles((data ?? []) as ProfileRow[]);
    }
    setLoadingProfiles(false);
  }, [supabase, user]);

  useEffect(() => {
    void loadProfiles();
  }, [loadProfiles, profile?.is_public]);

  useEffect(() => {
    if (selectedId && !profiles.some((item) => item.id === selectedId)) {
      setSelectedId(null);
      setSelectedSolves([]);
    }
  }, [profiles, selectedId]);

  useEffect(() => {
    if (!supabase || !selectedId) {
      setSelectedSolves([]);
      setLoadingSolves(false);
      return;
    }

    let cancelled = false;
    setLoadingSolves(true);
    setError(null);
    void supabase
      .from("cloud_solves")
      .select("id,user_id,event,scramble,time_ms,penalty,created_at")
      .eq("user_id", selectedId)
      .eq("event", selectedEvent)
      .order("created_at", { ascending: false })
      .limit(500)
      .then(({ data, error: loadError }) => {
        if (cancelled) {
          return;
        }
        if (loadError) {
          setError(loadError.message);
        } else {
          setSelectedSolves(
            ((data ?? []) as CloudSolveRow[]).map(cloudRowToSolve),
          );
        }
        setLoadingSolves(false);
      });

    return () => {
      cancelled = true;
    };
  }, [supabase, selectedId, selectedEvent]);

  const selectProfile = (profile: ProfileRow) => {
    setSelectedId(profile.id);
    setSelectedEvent(DEFAULT_CUBE_EVENT);
    setSelectedSolves([]);
  };

  if (!configured || authLoading) {
    return null;
  }

  if (!user) {
    return (
      <section className="community" id="community">
        <div className="communityHeader">
          <div>
            <span className="label">Community</span>
            <h2>Public timers</h2>
          </div>
        </div>
        <p className="communityEmpty">
          Sign in with Google to share your timer and view public timers.
        </p>
      </section>
    );
  }

  const selectedProfile =
    profiles.find((profileItem) => profileItem.id === selectedId) ??
    (profile && profile.id === selectedId ? profile : null);
  const eventSolves = selectedSolves.filter(
    (solve) => normalizeCubeEvent(solve.event) === selectedEvent,
  );
  const eventInfo = cubeEventInfo(selectedEvent);
  const best = bestTimeMs(eventSolves);
  const ao5 = averageOf(eventSolves, 5);
  const ao12 = averageOf(eventSolves, 12);

  return (
    <section className="community" id="community">
      <div className="communityHeader">
        <div>
          <span className="label">Community</span>
          <h2>Public timers</h2>
        </div>
        <span className="communityManageHint">
          Sharing is in your account menu
        </span>
      </div>

      {error ? (
        <p className="communityError" role="alert">
          {error}
        </p>
      ) : null}

      {loadingProfiles ? (
        <p className="communityEmpty">Loading public profiles...</p>
      ) : profiles.length === 0 ? (
        <p className="communityEmpty">
          No public profiles yet. Turn on sharing to be the first.
        </p>
      ) : (
        <div className="profileList" aria-label="Public users">
          {profiles.map((profile) => {
            const label = profile.display_name || "CubePace user";
            return (
              <button
                key={profile.id}
                type="button"
                className="profileButton"
                aria-pressed={profile.id === selectedId}
                onClick={() => selectProfile(profile)}
              >
                {profile.avatar_url ? (
                  <img
                    className="avatar"
                    src={profile.avatar_url}
                    alt=""
                    width={30}
                    height={30}
                    referrerPolicy="no-referrer"
                  />
                ) : (
                  <span className="avatar avatarFallback" aria-hidden="true">
                    {label.slice(0, 1).toUpperCase()}
                  </span>
                )}
                <span>{label}</span>
                {profile.id === user.id ? <em>(you)</em> : null}
              </button>
            );
          })}
        </div>
      )}

      {selectedProfile ? (
        <div className="communityTimer">
          <div className="communityTimerHeader">
            <div>
              <span className="label">Selected timer</span>
              <h3>{selectedProfile.display_name || "CubePace user"}</h3>
            </div>
            <select
              className="eventSelect communityEventSelect"
              value={selectedEvent}
              onChange={(changeEvent) => {
                if (wasCubeEvent(changeEvent.target.value)) {
                  setSelectedEvent(changeEvent.target.value);
                }
              }}
              aria-label="Selected user event"
            >
              {CUBE_EVENTS.map((eventInfoItem) => (
                <option key={eventInfoItem.id} value={eventInfoItem.id}>
                  {eventInfoItem.label}
                </option>
              ))}
            </select>
          </div>

          <div className="stats">
            <CommunityStat
              label="Best"
              value={best === null ? "-" : formatTime(best)}
            />
            <CommunityStat label="Ao5" value={formatAverage(ao5)} />
            <CommunityStat label="Ao12" value={formatAverage(ao12)} />
            <CommunityStat label="Solves" value={String(eventSolves.length)} />
          </div>

          {loadingSolves ? (
            <p className="communityEmpty">Loading solves...</p>
          ) : eventSolves.length === 0 ? (
            <p className="communityEmpty">
              No {eventInfo.label} solves shared yet.
            </p>
          ) : (
            <ol className="communityHistory">
              {eventSolves.slice(0, 20).map((solve, index) => {
                const effective = effectiveTimeMs(solve);
                return (
                  <li
                    key={solve.id}
                    className={solve.penalty === "dnf" ? "dnf" : undefined}
                  >
                    <span className="index">
                      #{eventSolves.length - index}
                    </span>
                    <span className="solveTime">
                      {effective === null ? "DNF" : formatTime(effective)}
                    </span>
                    <span className="solveScramble" title={solve.scramble}>
                      {solve.scramble}
                    </span>
                  </li>
                );
              })}
            </ol>
          )}
        </div>
      ) : profiles.length > 0 ? (
        <p className="communityEmpty">
          Select a public profile to view their timer.
        </p>
      ) : null}
    </section>
  );
}

function wasCubeEvent(value: string): value is CubeEvent {
  return CUBE_EVENTS.some((event) => event.id === value);
}

function CommunityStat({ label, value }: { label: string; value: string }) {
  return (
    <div className="stat">
      <span className="statLabel">{label}</span>
      <span className="statValue">{value}</span>
    </div>
  );
}
