// backend/tests/routes/availability.test.js
require("../helpers");
const request = require("supertest");
const express = require("express");
const { mockQuery, mockConnect, makeToken } = require("../helpers");

function makeApp() {
  const app = express();
  app.use(express.json());
  app.use("/api/availability", require("../../routes/availability"));
  app.use((err, req, res, _next) => res.status(err.status||500).json({ error: err.message }));
  return app;
}

describe("GET /api/availability/:hairdresserId", () => {
  let app;
  beforeEach(() => { app = makeApp(); });

  it("retourne 422 si coiffeur inconnu", async () => {
    const res = await request(app).get("/api/availability/unknown");
    expect(res.status).toBe(422);
  });

  it("retourne les disponibilités groupées par date", async () => {
    mockQuery.mockResolvedValueOnce({ rows: [
      { date: "2026-06-15", slot: "09:00" },
      { date: "2026-06-15", slot: "10:00" },
      { date: "2026-06-16", slot: "14:00" },
    ]});
    const res = await request(app).get("/api/availability/y");
    expect(res.status).toBe(200);
    expect(res.body.availability["2026-06-15"]).toEqual(["09:00","10:00"]);
    expect(res.body.availability["2026-06-16"]).toEqual(["14:00"]);
  });
});

describe("GET /api/availability/:hairdresserId/:date", () => {
  let app;
  beforeEach(() => { app = makeApp(); });

  it("retourne 422 si date invalide", async () => {
    const res = await request(app).get("/api/availability/y/not-a-date");
    expect(res.status).toBe(422);
  });

  it("retourne les créneaux libres", async () => {
    mockQuery.mockResolvedValueOnce({ rows: [{ slot:"09:00" },{ slot:"11:00" }] });
    const res = await request(app).get("/api/availability/y/2026-06-15");
    expect(res.status).toBe(200);
    expect(res.body.freeSlots).toEqual(["09:00","11:00"]);
  });
});

describe("PUT /api/availability/:hairdresserId/:date (admin)", () => {
  let app;
  beforeEach(() => { app = makeApp(); });

  it("retourne 401 sans JWT", async () => {
    const res = await request(app).put("/api/availability/y/2026-06-15").send({ slots: ["09:00"] });
    expect(res.status).toBe(401);
  });

  it("retourne 403 si JWT appartient à un autre coiffeur", async () => {
    const token = makeToken("z"); // JWT de Z
    const res = await request(app)
      .put("/api/availability/y/2026-06-15") // tente de modifier Y
      .set("Authorization", `Bearer ${token}`)
      .send({ slots: ["09:00"] });
    expect(res.status).toBe(403);
  });

  it("enregistre les créneaux avec succès", async () => {
    const token = makeToken("y");
    mockConnect.mockReturnValueOnce({
      query: jest.fn()
        .mockResolvedValueOnce({})  // BEGIN
        .mockResolvedValueOnce({})  // DELETE
        .mockResolvedValueOnce({})  // INSERT bulk
        .mockResolvedValueOnce({}), // COMMIT
      release: jest.fn(),
    });
    const res = await request(app)
      .put("/api/availability/y/2026-06-15")
      .set("Authorization", `Bearer ${token}`)
      .send({ slots: ["09:00","10:00"] });
    expect(res.status).toBe(200);
    expect(res.body.slots).toEqual(["09:00","10:00"]);
  });
});
