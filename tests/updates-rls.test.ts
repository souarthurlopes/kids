import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { URL } from "node:url";
import { PGlite } from "@electric-sql/pglite";

// In-memory PostgreSQL, actual RLS execution, synthetic identities. No remote database.
test("PostgreSQL RLS: relatos infantis só para professores da matrícula; família para responsáveis e professores", async () => {
  const db = new PGlite();
  const parentA = "10000000-0000-4000-8000-000000000001",
    teacherA = "10000000-0000-4000-8000-000000000002",
    teacherB = "10000000-0000-4000-8000-000000000003",
    parentB = "10000000-0000-4000-8000-000000000004";
  const lia = "40000000-0000-4000-8000-000000000001",
    noah = "40000000-0000-4000-8000-000000000002",
    unassigned = "40000000-0000-4000-8000-000000000003";
  try {
    await db.exec(`create role authenticated; create role anon; create schema auth;
      create table auth.users(id uuid primary key,raw_user_meta_data jsonb default '{}');
      create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;
      grant usage on schema auth,public to authenticated,anon;
      alter default privileges in schema public grant all on tables to authenticated,anon;`);
    await db.exec(
      await readFile(
        new URL("../supabase/migrations/001_initial.sql", import.meta.url),
        "utf8",
      ),
    );
    await db.exec(
      await readFile(
        new URL(
          "../supabase/migrations/004_daily_family_updates.sql",
          import.meta.url,
        ),
        "utf8",
      ),
    );
    for (const id of [parentA, teacherA, teacherB, parentB])
      await db.query("insert into auth.users(id) values($1)", [id]);
    await db.exec(`insert into public.institutions values('20000000-0000-4000-8000-000000000001','Instituição A'),('20000000-0000-4000-8000-000000000002','Instituição B');
      update public.profiles set role='teacher',institution_id='20000000-0000-4000-8000-000000000001' where id='${teacherA}';
      update public.profiles set role='teacher',institution_id='20000000-0000-4000-8000-000000000002' where id='${teacherB}';
      insert into public.classes values('30000000-0000-4000-8000-000000000001','20000000-0000-4000-8000-000000000001','${teacherA}','Turma A'),('30000000-0000-4000-8000-000000000002','20000000-0000-4000-8000-000000000002','${teacherB}','Turma B');
      insert into public.children(id,guardian_id,name,age,consent_at) values('${lia}','${parentA}','Lia',7,now()),('${noah}','${parentB}','Noah',5,now()),('${unassigned}','${parentA}','Sem matrícula',6,now());
      insert into public.enrollments values('${lia}','30000000-0000-4000-8000-000000000001'),('${noah}','30000000-0000-4000-8000-000000000002');`);
    async function as(id: string, role = "authenticated") {
      await db.exec(`reset role; set role ${role};`);
      await db.query("select set_config('request.jwt.claim.sub',$1,false)", [
        id,
      ]);
    }
    async function submit(
      child: string,
      guardian: string,
      body = "Mensagem privada do dia",
    ) {
      return db.query(
        "insert into public.child_day_reports(child_id,guardian_id,body) values($1,$2,$3)",
        [child, guardian, body],
      );
    }
    await as(parentA);
    await submit(lia, parentA);
    assert.equal(
      (await db.query("select * from public.child_day_reports")).rows.length,
      0,
    );
    await assert.rejects(
      db.query(
        "insert into public.child_day_reports(child_id,guardian_id,body) values($1,$2,'Tentativa com retorno') returning body",
        [lia, parentA],
      ),
      /row-level security/i,
    );
    await assert.rejects(submit(noah, parentA), /row-level security/i);
    await assert.rejects(submit(lia, parentB), /row-level security/i);
    await assert.rejects(submit(unassigned, parentA), /row-level security/i);
    await db.query(
      "insert into public.family_updates(child_id,guardian_id,school_body,home_body) values($1,$2,'Escola: ajudou um colega','Casa: contou uma história')",
      [lia, parentA],
    );
    assert.equal(
      (await db.query("select * from public.family_updates")).rows.length,
      1,
    );
    await assert.rejects(
      db.query(
        "insert into public.family_updates(child_id,guardian_id) values($1,$2)",
        [lia, parentA],
      ),
      /check constraint/i,
    );
    await as(parentB);
    await submit(noah, parentB, "Mensagem de outra instituição");
    assert.equal(
      (await db.query("select * from public.child_day_reports")).rows.length,
      0,
    );
    assert.equal(
      (await db.query("select * from public.family_updates")).rows.length,
      0,
    );
    await as(teacherA);
    const day = (
      await db.query<{ body: string }>(
        "select body from public.child_day_reports",
      )
    ).rows;
    assert.deepEqual(
      day.map((r) => r.body),
      ["Mensagem privada do dia"],
    );
    assert.equal(
      (await db.query("select * from public.family_updates")).rows.length,
      1,
    );
    await assert.rejects(submit(lia, teacherA), /row-level security/i);
    await assert.rejects(
      db.exec("delete from public.child_day_reports"),
      /permission denied/i,
    );
    assert.equal(
      (await db.query("delete from public.family_updates returning id")).rows
        .length,
      0,
    );
    await as(teacherB);
    assert.deepEqual(
      (
        await db.query<{ body: string }>(
          "select body from public.child_day_reports",
        )
      ).rows.map((r) => r.body),
      ["Mensagem de outra instituição"],
    );
    assert.equal(
      (await db.query("select * from public.family_updates")).rows.length,
      0,
    );
    await as(parentA);
    assert.equal(
      (await db.query("delete from public.family_updates returning id")).rows
        .length,
      1,
    );
    await as("", "anon");
    await assert.rejects(
      db.exec("select * from public.child_day_reports"),
      /permission denied/i,
    );
    await assert.rejects(
      db.exec("select * from public.family_updates"),
      /permission denied/i,
    );
  } finally {
    await db.close();
  }
});
