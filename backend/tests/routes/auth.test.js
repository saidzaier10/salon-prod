// backend/tests/routes/auth.test.js
require("../helpers");
const request = require("supertest");
const bcrypt  = require("bcrypt");
const express = require("express");
const { mockQuery } = require("../helpers");

// Créer une mini-app Express pour les tests
function makeApp() {
  const app = express();
  app.use(express.json());
  app.use("/api/auth", require("../../routes/auth"));
  app.use((err, req, res, _next) => res.status(500).json({ error: err.message }));
  return app;
}

describe("POST /api/auth/login", () => {
  let app;
  const validHash = bcrypt.hashSync("1111", 4); // rounds=4 pour la rapidité des tests

  beforeEach(() => { app = makeApp(); });

  it("retourne 400 si hairdresserId manquant", async () => {
    const res = await request(app).post("/api/auth/login").send({ pin: "1111" });
    expect(res.status).toBe(422);
    expect(res.body.fields.some(f => f.field === "hairdresserId")).toBe(true);
  });

  it("retourne 422 si PIN non numérique", async () => {
    const res = await request(app).post("/api/auth/login").send({ hairdresserId: "y", pin: "abcd" });
    expect(res.status).toBe(422);
    expect(res.body.fields.some(f => f.field === "pin")).toBe(true);
  });

  it("retourne 422 si PIN < 4 chiffres", async () => {
    const res = await request(app).post("/api/auth/login").send({ hairdresserId: "y", pin: "111" });
    expect(res.status).toBe(422);
  });

  it("retourne 401 générique si coiffeur introuvable", async () => {
    mockQuery
      .mockResolvedValueOnce({ rows: [] }) // getLockoutState
      .mockResolvedValueOnce({ rows: [] }) // hairdresser not found
      .mockResolvedValueOnce({ rows: [{ count: 1 }] }); // incrementAttempts
    const res = await request(app).post("/api/auth/login").send({ hairdresserId: "y", pin: "1111" });
    expect(res.status).toBe(401);
    expect(res.body.error).toMatch(/invalides/i);
  });

  it("retourne 401 si PIN incorrect", async () => {
    mockQuery
      .mockResolvedValueOnce({ rows: [] }) // getLockoutState
      .mockResolvedValueOnce({ rows: [{ id: "y", name: "Y", pin_hash: validHash }] }) // load hairdresser
      .mockResolvedValueOnce({ rows: [{ count: 1 }] }); // incrementAttempts

    const res = await request(app).post("/api/auth/login").send({ hairdresserId: "y", pin: "9999" });
    expect(res.status).toBe(401);
    expect(res.body.error).toMatch(/invalides/i);
  });

  it("retourne la session admin et pose un cookie HttpOnly si PIN correct", async () => {
    mockQuery
      .mockResolvedValueOnce({ rows: [] }) // getLockoutState
      .mockResolvedValueOnce({ rows: [{ id: "y", name: "Y", pin_hash: validHash }] }) // load hairdresser
      .mockResolvedValueOnce({ rows: [] }); // clearAttempts

    const res = await request(app).post("/api/auth/login").send({ hairdresserId: "y", pin: "1111" });
    expect(res.status).toBe(200);
    expect(res.body).not.toHaveProperty("token");
    expect(res.body.hairdresser.id).toBe("y");
    expect(Array.isArray(res.headers["set-cookie"])).toBe(true);
    expect(res.headers["set-cookie"].join("; ")).toMatch(/auth_token=/);
  });

  it("retourne 429 si le compte est déjà verrouillé", async () => {
    const lockedUntil = new Date(Date.now() + 20_000).toISOString();
    mockQuery.mockResolvedValueOnce({ rows: [{ count: 0, locked_until: lockedUntil }] });

    const res = await request(app).post("/api/auth/login").send({ hairdresserId: "y", pin: "1111" });
    expect(res.status).toBe(429);
    expect(res.body.remainingSeconds).toBeGreaterThan(0);
  });

  it("déclenche un lockout quand le nombre maximal d'essais est atteint", async () => {
    mockQuery
      .mockResolvedValueOnce({ rows: [] }) // getLockoutState
      .mockResolvedValueOnce({ rows: [{ id: "y", name: "Y", pin_hash: validHash }] }) // load hairdresser
      .mockResolvedValueOnce({ rows: [{ count: 3 }] }) // incrementAttempts reaches MAX
      .mockResolvedValueOnce({ rows: [] }); // setLocked

    const res = await request(app).post("/api/auth/login").send({ hairdresserId: "y", pin: "0000" });
    expect(res.status).toBe(429);
    expect(res.body.error).toMatch(/bloqué/i);
  });
});
