import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { URL } from "node:url";
import { PGlite } from "@electric-sql/pglite";
test("PostgreSQL: cotas de voz são privadas, atômicas e bloqueiam consumo por conta e global", async () => {
  const db = new PGlite();
  const user = "10000000-0000-4000-8000-000000000001";
  try {
    await db.exec(
      "create role anon; create role authenticated; create role service_role; grant usage on schema public to anon,authenticated,service_role;",
    );
    await db.exec(
      await readFile(
        new URL("../supabase/migrations/005_voice_quota.sql", import.meta.url),
        "utf8",
      ),
    );
    for (const role of ["anon", "authenticated"]) {
      await db.exec(`set role ${role}`);
      await assert.rejects(
        db.query("select * from public.voice_usage"),
        /permission denied/i,
      );
      await assert.rejects(
        db.query("select public.consume_voice_quota($1,10)", [user]),
        /permission denied/i,
      );
      await db.exec("reset role");
    }
    const consume = async (count: number) => {
      await db.exec("set role service_role");
      try {
        return (
          await db.query<{ allowed: boolean }>(
            "select public.consume_voice_quota($1,$2) as allowed",
            [user, count],
          )
        ).rows[0].allowed;
      } finally {
        await db.exec("reset role");
      }
    };
    assert.equal(await consume(0), false);
    assert.equal(await consume(1801), false);
    for (let i = 0; i < 30; i++) assert.equal(await consume(10), true);
    assert.equal(await consume(10), false);
    const before = (
      await db.query<{ characters: number }>(
        "select characters from public.voice_usage where scope='global'",
      )
    ).rows[0].characters;
    assert.equal(before, 300);
    await db.exec(
      "update public.voice_usage set window_start=now()-interval '2 minutes',characters=49999 where scope like 'user:%'",
    );
    assert.equal(await consume(2), false);
    assert.equal(await consume(1), true);
    await db.exec(
      "update public.voice_usage set usage_day=current_date-1,window_start=now()-interval '2 minutes'",
    );
    assert.equal(await consume(10), true);
    await db.exec(
      "update public.voice_usage set characters=500000 where scope='global'",
    );
    assert.equal(await consume(1), false);
  } finally {
    await db.close();
  }
});
