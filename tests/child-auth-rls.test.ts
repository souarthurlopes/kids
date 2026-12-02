import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { URL } from "node:url";
import { PGlite } from "@electric-sql/pglite";
test("PostgreSQL: identidade infantil só lê seus dados, não escala função e bloqueio/revogação/reset invalidam tokens antigos", async () => {
  const db = new PGlite();
  const parent = "10000000-0000-4000-8000-000000000001",
    otherParent = "10000000-0000-4000-8000-000000000002",
    teacher = "10000000-0000-4000-8000-000000000003",
    otherTeacher = "10000000-0000-4000-8000-000000000004";
  const kid = "10000000-0000-4000-8000-000000000011",
    sibling = "10000000-0000-4000-8000-000000000012",
    newKid = "10000000-0000-4000-8000-000000000013";
  const lia = "20000000-0000-4000-8000-000000000001",
    noah = "20000000-0000-4000-8000-000000000002",
    eve = "20000000-0000-4000-8000-000000000003";
  const org = "30000000-0000-4000-8000-000000000001",
    otherOrg = "30000000-0000-4000-8000-000000000002",
    room = "40000000-0000-4000-8000-000000000001",
    otherRoom = "40000000-0000-4000-8000-000000000002";
  const lesson = "50000000-0000-4000-8000-000000000001",
    draft = "50000000-0000-4000-8000-000000000002",
    otherLesson = "50000000-0000-4000-8000-000000000003";
  const account = "60000000-0000-4000-8000-000000000001",
    otherAccount = "60000000-0000-4000-8000-000000000002",
    session = "70000000-0000-4000-8000-000000000001",
    newSession = "70000000-0000-4000-8000-000000000002";
  try {
    await db.exec(`create role authenticated;create role anon;create role service_role;create schema auth;
 create table auth.users(id uuid primary key,email text,raw_user_meta_data jsonb default '{}',raw_app_meta_data jsonb default '{}');
 create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;
 create function auth.jwt() returns jsonb language sql stable as $$select coalesce(nullif(current_setting('request.jwt.claims',true),''),'{}')::jsonb$$;
 grant usage on schema public,auth to authenticated,anon,service_role;
 alter default privileges in schema public grant all on tables to authenticated,anon;`);
    for (const file of [
      "001_initial.sql",
      "002_publish_lessons.sql",
      "004_daily_family_updates.sql",
      "006_child_accounts.sql",
    ])
      await db.exec(
        await readFile(
          new URL("../supabase/migrations/" + file, import.meta.url),
          "utf8",
        ),
      );
    for (const id of [parent, otherParent, teacher, otherTeacher])
      await db.query("insert into auth.users(id) values($1)", [id]);
    for (const id of [kid, sibling, newKid])
      await db.query(
        "insert into auth.users(id,email,raw_app_meta_data) values($1,$2,'{\"powerkids_child\":true}')",
        [id, `test-${id}@example.test`],
      );
    await db.exec(`insert into public.institutions values('${org}','A'),('${otherOrg}','B');
 update public.profiles set role='teacher',institution_id='${org}' where id='${teacher}';update public.profiles set role='teacher',institution_id='${otherOrg}' where id='${otherTeacher}';
 insert into public.classes values('${room}','${org}','${teacher}','A'),('${otherRoom}','${otherOrg}','${otherTeacher}','B');
 insert into public.children(id,guardian_id,name,age,consent_at) values('${lia}','${parent}','Lia',7,now()),('${noah}','${parent}','Noah',5,now()),('${eve}','${otherParent}','Eve',6,now());
 insert into public.enrollments values('${lia}','${room}'),('${noah}','${room}'),('${eve}','${otherRoom}');
 insert into public.lesson_plans(id,class_id,title,body,published_at) values('${lesson}','${room}','Publicada','Texto',now()),('${draft}','${room}','Rascunho','Privado',null),('${otherLesson}','${otherRoom}','Outra turma','Privado',now());
 insert into public.child_preferences values('${lia}','{"voiceEngine":"device"}'),('${noah}','{}');
 insert into public.family_updates(child_id,guardian_id,home_body) values('${lia}','${parent}','Dado adulto');
 insert into public.observations(child_id,teacher_id,body) values('${lia}','${teacher}','Dado pedagógico');
 insert into public.attendance(child_id,class_id,meeting_date,status) values('${lia}','${room}',current_date,'present');
 insert into public.child_accounts(id,child_id,guardian_id,username,auth_email) values('${account}','${lia}','${parent}','lia.teste','test-${kid}@example.test'),('${otherAccount}','${noah}','${parent}','noah.teste','test-${sibling}@example.test');`);
    async function as(id: string, sessionId = session, role = "authenticated") {
      await db.exec(`reset role;set role ${role}`);
      await db.query(
        "select set_config('request.jwt.claim.sub',$1,false),set_config('request.jwt.claims',$2,false)",
        [id, JSON.stringify({ sub: id, session_id: sessionId })],
      );
    }
    async function service(sql: string, params: unknown[] = []) {
      await db.exec("reset role;set role service_role");
      try {
        return await db.query<any>(sql, params);
      } finally {
        await db.exec("reset role");
      }
    }
    assert.equal(
      (
        await service("select public.activate_child_account($1,$2) as ok", [
          account,
          kid,
        ])
      ).rows[0].ok,
      true,
    );
    assert.equal(
      (
        await service("select public.activate_child_account($1,$2) as ok", [
          otherAccount,
          sibling,
        ])
      ).rows[0].ok,
      true,
    );
    await as(kid);
    assert.equal(
      (await db.query("select * from public.children")).rows.length,
      0,
    ); // Direct Auth login without allowlisted session grants nothing.
    await service("select public.register_child_session($1,$2,1)", [
      account,
      session,
    ]);
    await as(kid);
    assert.deepEqual(
      (
        await db.query<{ id: string }>("select id from public.children")
      ).rows.map((v) => v.id),
      [lia],
    );
    assert.equal(
      (await db.query("select * from public.classes")).rows.length,
      1,
    );
    assert.deepEqual(
      (
        await db.query<{ id: string }>("select id from public.lesson_plans")
      ).rows.map((v) => v.id),
      [lesson],
    );
    for (const table of [
      "observations",
      "attendance",
      "family_updates",
      "child_day_reports",
    ])
      assert.equal(
        (await db.query(`select * from public.${table}`)).rows.length,
        0,
      );
    for (const table of [
      "child_accounts",
      "child_login_sessions",
      "child_login_usage",
    ])
      await assert.rejects(
        db.query(`select * from public.${table}`),
        /permission denied/i,
      );
    await assert.rejects(
      db.query("select public.child_access_info($1)", [lia]),
      /não autorizado/i,
    );
    await assert.rejects(
      db.query("select public.register_child_session($1,$2,1)", [
        account,
        newSession,
      ]),
      /permission denied/i,
    );
    await db.query("update public.profiles set role='parent' where id=$1", [
      kid,
    ]);
    await assert.rejects(
      db.query(
        "insert into public.children(guardian_id,name,age,consent_at) values($1,'Fake',5,now())",
        [kid],
      ),
      /row-level security/i,
    );
    await db.query(
      "insert into public.progress(child_id,lesson_id) values($1,$2)",
      [lia, lesson],
    );
    await assert.rejects(
      db.query(
        "insert into public.progress(child_id,lesson_id) values($1,$2)",
        [noah, lesson],
      ),
      /row-level security/i,
    );
    await assert.rejects(
      db.query(
        "insert into public.progress(child_id,lesson_id) values($1,$2)",
        [lia, draft],
      ),
      /row-level security/i,
    );
    await assert.rejects(
      db.query(
        "insert into public.progress(child_id,lesson_id) values($1,$2)",
        [lia, otherLesson],
      ),
      /row-level security/i,
    );
    await db.query(
      "insert into public.child_day_reports(child_id,guardian_id,body) values($1,$2,'Meu dia')",
      [lia, kid],
    );
    assert.equal(
      (await db.query("select * from public.child_day_reports")).rows.length,
      0,
    );
    await assert.rejects(
      db.query(
        "insert into public.child_day_reports(child_id,guardian_id,body) values($1,$2,'Intruso')",
        [noah, kid],
      ),
      /não autorizada|row-level/i,
    );
    await as(teacher);
    assert.equal(
      (
        await db.query<{ guardian_id: string }>(
          "select guardian_id from public.child_day_reports",
        )
      ).rows[0].guardian_id,
      parent,
    );
    await as(otherTeacher);
    assert.equal(
      (await db.query("select * from public.child_day_reports")).rows.length,
      0,
    );
    await as(parent);
    assert.equal(
      (await db.query("select * from public.child_day_reports")).rows.length,
      0,
    );
    assert.ok(
      (await db.query("select public.child_access_info($1)", [lia])).rows
        .length,
    );
    await as(otherParent);
    await assert.rejects(
      db.query("select public.child_access_info($1)", [lia]),
      /não autorizado/i,
    );
    await assert.rejects(
      service("select public.change_child_access($1,$2,'block')", [
        otherParent,
        lia,
      ]),
      /não autorizado/i,
    );
    await service("select public.change_child_access($1,$2,'block')", [
      parent,
      lia,
    ]);
    await as(kid);
    assert.equal(
      (await db.query("select * from public.children")).rows.length,
      0,
    );
    assert.equal(
      (await db.query("select * from public.profiles")).rows.length,
      0,
    );
    await service("select public.change_child_access($1,$2,'enable')", [
      parent,
      lia,
    ]);
    await as(kid);
    assert.equal(
      (await db.query("select * from public.children")).rows.length,
      0,
    ); // Old JWT stays invalid after unblocking.
    await db.exec("reset role");
    const v = (
      await db.query<{ version: number }>(
        "select version from public.child_accounts where id=$1",
        [account],
      )
    ).rows[0].version;
    await service("select public.register_child_session($1,$2,$3)", [
      account,
      newSession,
      v,
    ]);
    await as(kid, newSession);
    assert.equal(
      (await db.query("select * from public.children")).rows.length,
      1,
    );
    const reset = (
      await service("select public.change_child_access($1,$2,'reset') as op", [
        parent,
        lia,
      ])
    ).rows[0].op;
    await as(kid, newSession);
    assert.equal(
      (await db.query("select * from public.children")).rows.length,
      0,
    );
    await service(
      "select public.change_child_access($1,$2,'finish_reset',$3,'active',$4,$5)",
      [parent, lia, reset.version, newKid, `test-${newKid}@example.test`],
    );
    await service("select public.register_child_session($1,$2,$3)", [
      account,
      newSession,
      reset.version,
    ]);
    await as(kid, newSession);
    assert.equal(
      (await db.query("select * from public.children")).rows.length,
      0,
    ); // Even a correct session ID cannot change identity.
    await as(newKid, newSession);
    assert.equal(
      (await db.query("select * from public.children")).rows.length,
      1,
    );
    assert.equal(
      (await db.query("select * from public.progress")).rows.length,
      1,
    );
    await db.exec("reset role");
    const nameHash = "a".repeat(64),
      ipHash = "b".repeat(64);
    for (let i = 0; i < 5; i++)
      assert.equal(
        (
          await service(
            "select public.consume_child_login_quota($1,$2) as ok",
            [nameHash, ipHash],
          )
        ).rows[0].ok,
        true,
      );
    assert.equal(
      (
        await service("select public.consume_child_login_quota($1,$2) as ok", [
          nameHash,
          ipHash,
        ])
      ).rows[0].ok,
      false,
    );
    assert.equal(
      (
        await service(
          "select public.consume_child_login_quota(null,$1) as ok",
          [ipHash],
        )
      ).rows[0].ok,
      false,
    );
    await db.exec("reset role");
    await db.exec(
      "update public.child_login_usage set window_start=now()-interval '2 minutes'",
    );
    assert.equal(
      (
        await service("select public.consume_child_login_quota($1,$2) as ok", [
          nameHash,
          ipHash,
        ])
      ).rows[0].ok,
      true,
    );
    await as(parent, newSession);
    await db.query("select public.logout_child_session()");
    await as(newKid, newSession);
    assert.equal(
      (await db.query("select * from public.children")).rows.length,
      1,
    );
    await db.query("select public.logout_child_session()");
    assert.equal(
      (await db.query("select * from public.children")).rows.length,
      0,
    );
    await db.exec("reset role");
    await db.query("delete from auth.users where id=$1", [kid]);
    assert.equal(
      (await db.query("select * from public.children where id=$1", [lia])).rows
        .length,
      1,
    );
  } finally {
    await db.close();
  }
});
