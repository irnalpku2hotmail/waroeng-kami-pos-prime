import type { ToolContext } from "@lovable.dev/mcp-js";
import { supabaseForUser } from "./supabase";

const STAFF_ROLES: ReadonlySet<string> = new Set([
  "admin",
  "manager",
  "staff",
  "cashier",
]);

export async function staffSupabase(ctx: ToolContext) {
  const userId = ctx.getUserId();
  if (!ctx.isAuthenticated() || !userId) return null;

  const client = supabaseForUser(ctx);
  const { data, error } = await client
    .from("profiles")
    .select("role")
    .eq("id", userId)
    .maybeSingle();

  if (error) throw new Error("Could not verify staff access.");
  if (!data || !STAFF_ROLES.has(data.role)) return null;
  return client;
}