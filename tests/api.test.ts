// @vitest-environment node
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { SignJWT, createLocalJWKSet, exportJWK, generateKeyPair } from "jose";
import { productionConfig, type ServerConfig } from "../server/config";
import { verifyGoogleIdToken } from "../server/google";
import { handle } from "../server/handlers";
import { academy } from "../src/content";
import { LEGAL_UPDATED } from "../src/legalVersion";
import { db } from "../server/db";

const dir = mkdtempSync(join(tmpdir(), "academy-api-"));
let n = 0;
const config = (over: Partial<ServerConfig> = {}): ServerConfig => ({
  dbUrl: `file:${join(dir, `t${n++}.db`)}`,
  sessionSecret: "x".repeat(32),
  googleClientId: "ours.apps.googleusercontent.com",
  devLogin: true,
  secureCookie: false,
  ...over,
});

const [l1, l2] = academy.lessons;

function client(cfg: ServerConfig) {
  let cookie = "";
  return async (method: string, path: string, body?: unknown, headers: Record<string, string> = {}) => {
    const res = await handle(
      new Request(`http://localhost:4173${path}`, {
        method,
        headers: { "content-type": "application/json", ...(cookie ? { cookie } : {}), ...headers },
        body: body === undefined ? undefined : JSON.stringify(body),
      }),
      cfg,
    );
    const set = res.headers.get("set-cookie");
    if (set) cookie = set.split(";")[0].endsWith("=") ? "" : set.split(";")[0];
    return { status: res.status, body: await res.json(), setCookie: set };
  };
}

describe("API (spec 002)", () => {
  it("without a session: no user, progress is 401", async () => {
    const call = client(config());
    const s = await call("GET", "/api/session");
    expect(s.body).toMatchObject({ user: null, devLogin: true, googleClientId: "ours.apps.googleusercontent.com" });
    expect((await call("GET", "/api/progress")).status).toBe(401);
  });

  it("test sign-in sets an HttpOnly cookie and progress is stored per account", async () => {
    const call = client(config());
    const login = await call("POST", "/api/session", { dev: true });
    expect(login.status).toBe(200);
    expect(login.setCookie).toMatch(/academy_session=.+; Path=\/; HttpOnly; SameSite=Lax/);
    expect((await call("GET", "/api/session")).body.user.name).toBe("Estudiante de prueba");
    expect((await call("POST", "/api/progress", { done: [l1.id, l2.id, l1.id] })).body.done).toEqual([l1.id, l2.id]);
    expect((await call("PUT", "/api/progress", { id: l1.id, done: false })).body.done).toEqual([l2.id]);
    expect((await call("GET", "/api/progress")).body.done).toEqual([l2.id]);
  });

  it("rejects lesson ids that are not in the content", async () => {
    const call = client(config());
    await call("POST", "/api/session", { dev: true });
    expect((await call("POST", "/api/progress", { done: ["no-existe"] })).status).toBe(400);
    expect((await call("PUT", "/api/progress", { id: "no-existe", done: true })).status).toBe(400);
  });

  it("a tampered cookie is no session", async () => {
    const cfg = config();
    const res = await handle(new Request("http://localhost/api/progress", { headers: { cookie: "academy_session=abc.def.ghi" } }), cfg);
    expect(res.status).toBe(401);
  });

  it("the test sign-in does not exist when devLogin is off", async () => {
    const call = client(config({ devLogin: false }));
    expect((await call("POST", "/api/session", { dev: true })).status).toBe(404);
  });

  it("Google: a rejected token is 401 and creates no account; a valid one signs in as google:<sub>", async () => {
    const bad = client(config({ verifyGoogle: async () => { throw new Error("aud"); } }));
    expect((await bad("POST", "/api/session", { credential: "x", terms: LEGAL_UPDATED })).status).toBe(401);
    const good = client(config({ verifyGoogle: async () => ({ sub: "123", email: "a@b.co", name: "Ana" }) }));
    expect((await good("POST", "/api/session", { credential: "x", terms: LEGAL_UPDATED })).body.user).toEqual({ id: "google:123", email: "a@b.co", name: "Ana" });
  });

  it("Google sign-in needs the accepted terms and stores version and first date; deleting the account removes them", async () => {
    let now = 1000;
    const cfg = config({ now: () => now, verifyGoogle: async () => ({ sub: "9", email: "a@b.co", name: "Ana" }) });
    const call = client(cfg);
    const rows = async () => (await (await db(cfg.dbUrl)).execute("SELECT user_id, version, accepted_at FROM legal_acceptances ORDER BY version")).rows
      .map((r) => [r.user_id, r.version, r.accepted_at]);
    for (const terms of [undefined, "x", "2999-01-01"]) {
      const res = await call("POST", "/api/session", { credential: "x", terms });
      expect(res.status).toBe(400);
      expect(res.setCookie).toBeNull();
    }
    expect((await (await db(cfg.dbUrl)).execute("SELECT id FROM users")).rows).toHaveLength(0);
    await call("POST", "/api/session", { credential: "x", terms: "2026-01-01" });
    now = 2000;
    await call("POST", "/api/session", { credential: "x", terms: LEGAL_UPDATED });
    now = 3000;
    await call("POST", "/api/session", { credential: "x", terms: LEGAL_UPDATED });
    expect(await rows()).toEqual([["google:9", "2026-01-01", 1000], ["google:9", LEGAL_UPDATED, 2000]]);
    await call("DELETE", "/api/account");
    expect(await rows()).toEqual([]);
  });

  it("mutations from another origin are refused", async () => {
    const call = client(config());
    expect((await call("POST", "/api/session", { dev: true }, { origin: "https://evil.example" })).status).toBe(403);
  });

  it("signing out clears the cookie; deleting the account removes its progress", async () => {
    const cfg = config();
    const call = client(cfg);
    await call("POST", "/api/session", { dev: true });
    await call("POST", "/api/progress", { done: [l1.id] });
    expect((await call("DELETE", "/api/account")).status).toBe(200);
    expect((await call("GET", "/api/session")).body.user).toBeNull();
    const again = client(cfg);
    await again("POST", "/api/session", { dev: true });
    expect((await again("GET", "/api/progress")).body.done).toEqual([]);
  });

  it("production config never enables the test sign-in and names what is missing", () => {
    expect(productionConfig({})).toEqual({ missing: ["TURSO_DATABASE_URL", "SESSION_SECRET", "GOOGLE_CLIENT_ID"] });
    const c = productionConfig({ TURSO_DATABASE_URL: "libsql://x", SESSION_SECRET: "s", GOOGLE_CLIENT_ID: "id" });
    expect(c).toMatchObject({ devLogin: false, secureCookie: true });
  });
});

describe("Google ID token verification (FR-002)", async () => {
  const { publicKey, privateKey } = await generateKeyPair("RS256");
  const jwks = createLocalJWKSet({ keys: [{ ...(await exportJWK(publicKey)), kid: "k1", alg: "RS256" }] });
  const token = (claims: Record<string, unknown>, aud: string) =>
    new SignJWT({ email: "a@b.co", email_verified: true, name: "Ana", ...claims })
      .setProtectedHeader({ alg: "RS256", kid: "k1" }).setIssuer("https://accounts.google.com").setAudience(aud)
      .setSubject("123").setIssuedAt().setExpirationTime("5m").sign(privateKey);

  it("accepts our audience", async () => {
    expect(await verifyGoogleIdToken(await token({}, "ours"), "ours", jwks)).toEqual({ sub: "123", email: "a@b.co", name: "Ana" });
  });
  it("rejects another client's audience", async () => {
    await expect(verifyGoogleIdToken(await token({}, "theirs"), "ours", jwks)).rejects.toThrow();
  });
  it("rejects an unverified email", async () => {
    await expect(verifyGoogleIdToken(await token({ email_verified: false }, "ours"), "ours", jwks)).rejects.toThrow();
  });
});
