import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { URL } from "node:url";
import { PGlite } from "@electric-sql/pglite";

test("schema de implantação preserva public, cria perfis seguros e isola famílias", async () => {
  const db = new PGlite();
  const a = "10000000-0000-4000-8000-000000000001";
  const b = "10000000-0000-4000-8000-000000000002";
  const child = "20000000-0000-4000-8000-000000000001";
  try {
    await db.exec(`
      create role anon; create role authenticated; create role service_role bypassrls;
      create schema auth; create schema storage;
      create table auth.users(id uuid primary key, raw_user_meta_data jsonb default '{}', raw_app_meta_data jsonb default '{}', email text);
      create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;
      create function auth.jwt() returns jsonb language sql stable as $$ select coalesce(nullif(current_setting('request.jwt.claims',true),''),'{}')::jsonb $$;
      grant usage on schema auth to authenticated,anon;
      create table storage.buckets(id text primary key,name text,public boolean,file_size_limit bigint,allowed_mime_types text[]);
      create table storage.objects(id uuid primary key default gen_random_uuid(),bucket_id text,name text);
      alter table storage.objects enable row level security;
      create table public.profiles(id uuid primary key, display_name text not null);
      create table public.children(id integer primary key,display_name text);
      insert into public.children values(1,'Registro anterior de teste');
      create function public.on_user_created() returns trigger language plpgsql security definer set search_path='' as $$ begin insert into public.profiles values(new.id,'Perfil anterior'); return new; end; $$;
      create trigger user_created after insert on auth.users for each row execute function public.on_user_created();
    `);
    await db.exec(
      await readFile(
        new URL(
          "../supabase/deployments/kids/001_app_schema.sql",
          import.meta.url,
        ),
        "utf8",
      ),
    );
    assert.equal(
      (
        await db.query<{ display_name: string }>(
          "select display_name from public.children",
        )
      ).rows[0].display_name,
      "Registro anterior de teste",
    );
    await db.query(
      "insert into auth.users(id,raw_user_meta_data) values($1,$2),($3,$4)",
      [
        a,
        { name: "Responsável A", role: "teacher" },
        b,
        { name: "Responsável B" },
      ],
    );
    assert.equal(
      (
        await db.query<{ n: number }>(
          "select count(*)::int as n from public.profiles",
        )
      ).rows[0].n,
      2,
    );
    assert.equal(
      (
        await db.query<{ role: string }>(
          "select role from power_kids.profiles where id=$1",
          [a],
        )
      ).rows[0].role,
      "parent",
    );
    const as = async (id: string) => {
      await db.exec("reset role; set role authenticated");
      await db.query("select set_config('request.jwt.claim.sub',$1,false)", [
        id,
      ]);
    };
    await as(a);
    assert.equal(
      (await db.query("select * from power_kids.profiles")).rows.length,
      1,
    );
    await assert.rejects(
      db.exec("update power_kids.profiles set role='teacher'"),
      /permission denied/,
    );
    await db.query(
      "insert into power_kids.children(id,guardian_id,name,age,consent_at) values($1,$2,'Criança de teste',7,now())",
      [child, a],
    );
    await db.query(
      "insert into power_kids.child_preferences(child_id,settings) values($1,'{}')",
      [child],
    );
    await as(b);
    assert.equal(
      (await db.query("select * from power_kids.children")).rows.length,
      0,
    );
    await assert.rejects(
      db.query(
        "insert into power_kids.children(guardian_id,name,age,consent_at) values($1,'Outra',7,now())",
        [a],
      ),
      /row-level security/,
    );
    await assert.rejects(
      db.exec("select * from power_kids.child_accounts"),
      /permission denied/,
    );
    await assert.rejects(
      db.exec("select power_kids.consume_child_login_quota('a','b')"),
      /permission denied/,
    );
    await db.exec("reset role; set role anon");
    await assert.rejects(
      db.exec("select * from power_kids.profiles"),
      /permission denied/,
    );
    await db.exec("reset role");
    const missingRls = await db.query(
      "select tablename from pg_tables where schemaname='power_kids' and not rowsecurity",
    );
    assert.equal(missingRls.rows.length, 0);
  } finally {
    await db.close();
  }
});
