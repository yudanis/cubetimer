import type { SupabaseClient } from "@supabase/supabase-js";
import {
  normalizeCubeEvent,
  type CubeEvent,
  type Penalty,
  type Solve,
} from "@cubetimer/shared";

export interface CloudSolveRow {
  id: string;
  user_id: string;
  event: string;
  scramble: string;
  time_ms: number;
  penalty: string;
  created_at: string;
}

function normalizePenalty(value: string): Penalty {
  return value === "+2" || value === "dnf" ? value : "none";
}

export function cloudRowToSolve(row: CloudSolveRow): Solve {
  return {
    id: row.id,
    event: normalizeCubeEvent(row.event),
    scramble: row.scramble,
    timeMs: row.time_ms,
    penalty: normalizePenalty(row.penalty),
    createdAt: row.created_at,
  };
}

function solveToRow(userId: string, solve: Solve): CloudSolveRow {
  return {
    id: solve.id,
    user_id: userId,
    event: normalizeCubeEvent(solve.event),
    scramble: solve.scramble,
    time_ms: solve.timeMs,
    penalty: solve.penalty,
    created_at: solve.createdAt,
  };
}

export async function uploadSolveToCloud(
  supabase: SupabaseClient,
  userId: string,
  solve: Solve,
): Promise<void> {
  const { error } = await supabase
    .from("cloud_solves")
    .upsert(solveToRow(userId, solve), { onConflict: "user_id,id" });
  if (error) {
    throw error;
  }
}

export async function deleteSolveFromCloud(
  supabase: SupabaseClient,
  userId: string,
  solveId: string,
): Promise<void> {
  const { error } = await supabase
    .from("cloud_solves")
    .delete()
    .eq("user_id", userId)
    .eq("id", solveId);
  if (error) {
    throw error;
  }
}

export async function clearEventFromCloud(
  supabase: SupabaseClient,
  userId: string,
  event: CubeEvent,
): Promise<void> {
  const { error } = await supabase
    .from("cloud_solves")
    .delete()
    .eq("user_id", userId)
    .eq("event", event);
  if (error) {
    throw error;
  }
}

export async function fetchCloudSolves(
  supabase: SupabaseClient,
  userId: string,
): Promise<Solve[]> {
  const pageSize = 1000;
  const maxRows = 20000;
  const rows: CloudSolveRow[] = [];

  for (let from = 0; from < maxRows; from += pageSize) {
    const { data, error } = await supabase
      .from("cloud_solves")
      .select("id,user_id,event,scramble,time_ms,penalty,created_at")
      .eq("user_id", userId)
      .order("created_at", { ascending: false })
      .order("id", { ascending: false })
      .range(from, from + pageSize - 1);

    if (error) {
      throw error;
    }

    const page = (data ?? []) as CloudSolveRow[];
    rows.push(...page);
    if (page.length < pageSize) {
      break;
    }
  }

  return rows.map(cloudRowToSolve);
}

export async function syncLocalAndCloud(
  supabase: SupabaseClient,
  userId: string,
  localSolves: Solve[],
): Promise<Solve[]> {
  if (localSolves.length > 0) {
    const rows = localSolves.map((solve) => solveToRow(userId, solve));
    const { error } = await supabase
      .from("cloud_solves")
      .upsert(rows, { onConflict: "user_id,id" });
    if (error) {
      throw error;
    }
  }

  return fetchCloudSolves(supabase, userId);
}
