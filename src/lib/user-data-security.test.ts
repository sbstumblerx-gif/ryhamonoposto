import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { PUBLIC_TABLES } from "./public-data.server";

// Read the deployed database's actual access rules rather than mocking RLS.
function query(sql: string): unknown {
  return JSON.parse(execFileSync("lovable", ["supabase", "query", sql, "--json"], { encoding: "utf8" }));
}
function output(sql: string): string { return JSON.stringify(query(sql)); }

describe("deployed private user data protections", () => {
  test("prediction rows are readable only by their owner, never anonymously", () => {
    const result = output(`select
      not has_table_privilege('anon', 'public.predictions', 'SELECT') as anonymous_blocked,
      count(*) = 1 and bool_and(roles = array['authenticated']::name[] and qual = '(user_id = auth.uid())') as owner_only
      from pg_policies where schemaname = 'public' and tablename = 'predictions' and cmd in ('SELECT', 'ALL')`);
    assert.match(result, /"anonymous_blocked":true/);
    assert.match(result, /"owner_only":true/);
  });
  test("votes are owner-only and result counts require a vote or a closed poll", () => {
    const result = output(`select
      count(*) = 1 and bool_and(roles = array['authenticated']::name[] and qual = '(user_id = auth.uid())') as owner_only,
      not has_function_privilege('anon', 'public.read_poll_result_counts(uuid)', 'EXECUTE') as anonymous_blocked
      from pg_policies where schemaname = 'public' and tablename = 'poll_votes' and cmd in ('SELECT', 'ALL')`);
    assert.match(result, /"owner_only":true/);
    assert.match(result, /"anonymous_blocked":true/);
    const definition = output(`select pg_get_functiondef('public.read_poll_result_counts(uuid)'::regprocedure) as definition`);
    assert.match(definition, /mine\.user_id = auth\.uid\(\)/);
    assert.match(definition, /p\.closes_at <= now\(\)/);
  });
  test("profiles are owner-only and public projection contains no linked account fields", () => {
    const result = output(`select
      not has_table_privilege('anon', 'public.profiles', 'SELECT') as anonymous_blocked,
      count(*) = 1 and bool_and(roles = array['authenticated']::name[] and qual = '(id = auth.uid())') as owner_only
      from pg_policies where schemaname = 'public' and tablename = 'profiles' and cmd in ('SELECT', 'ALL')`);
    assert.match(result, /"anonymous_blocked":true/);
    assert.match(result, /"owner_only":true/);
    const definition = output(`select pg_get_function_result('public.read_public_profile(uuid)'::regprocedure) as fields`);
    assert.match(definition, /TABLE\(id uuid, display_name text, avatar_url text, club_tag_club_id uuid\)/);
    assert.doesNotMatch(definition, /sv_user_id|sv_linked_at|sv_reward_claimed/);
  });
  test("fan point events cannot be read by anonymous or signed-in clients", () => {
    const result = output(`select
      not has_table_privilege('anon', 'public.fan_point_events', 'SELECT') as anonymous_blocked,
      not has_table_privilege('authenticated', 'public.fan_point_events', 'SELECT') as authenticated_blocked,
      count(*) = 0 as no_read_policies
      from pg_policies where schemaname = 'public' and tablename = 'fan_point_events' and cmd in ('SELECT', 'ALL')`);
    assert.match(result, /"anonymous_blocked":true/);
    assert.match(result, /"authenticated_blocked":true/);
    assert.match(result, /"no_read_policies":true/);
  });
  test("poll votes cannot be deleted or updated by users and poll reward claims are server-only", () => {
    const result = output(`select
      not has_table_privilege('authenticated', 'public.poll_votes', 'DELETE') as delete_blocked,
      not has_table_privilege('authenticated', 'public.poll_votes', 'UPDATE') as update_blocked,
      not has_table_privilege('anon', 'public.poll_reward_claims', 'SELECT') as claims_anon_blocked,
      not has_table_privilege('authenticated', 'public.poll_reward_claims', 'INSERT') as claims_auth_blocked`);
    assert.match(result, /"delete_blocked":true/);
    assert.match(result, /"update_blocked":true/);
    assert.match(result, /"claims_anon_blocked":true/);
    assert.match(result, /"claims_auth_blocked":true/);
  });
  test("profiles block client edits to server-managed reward and link fields", () => {
    const result = output(`select
      not has_column_privilege('authenticated', 'public.profiles', 'sv_reward_claimed', 'UPDATE') as reward_blocked,
      not has_column_privilege('authenticated', 'public.profiles', 'sv_user_id', 'UPDATE') as sv_id_blocked,
      has_column_privilege('authenticated', 'public.profiles', 'display_name', 'UPDATE') as name_allowed`);
    assert.match(result, /"reward_blocked":true/);
    assert.match(result, /"sv_id_blocked":true/);
    assert.match(result, /"name_allowed":true/);
  });
  test("predictions block client edits to points while allowing top3 updates", () => {
    const result = output(`select
      not has_column_privilege('authenticated', 'public.predictions', 'points', 'UPDATE') as points_update_blocked,
      not has_column_privilege('authenticated', 'public.predictions', 'points', 'INSERT') as points_insert_blocked,
      has_column_privilege('authenticated', 'public.predictions', 'top3', 'UPDATE') as top3_allowed`);
    assert.match(result, /"points_update_blocked":true/);
    assert.match(result, /"points_insert_blocked":true/);
    assert.match(result, /"top3_allowed":true/);
  });
  test("public data allow-list excludes authenticated-only tables", () => {
    const tables: readonly string[] = PUBLIC_TABLES;
    assert.equal(tables.includes("circuit_contracts"), false);
    assert.equal(tables.includes("official_entity_posts"), false);
    assert.equal(tables.includes("profiles"), false);
  });
});