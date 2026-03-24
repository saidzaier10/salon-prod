// backend/tests/services/validation.test.js
// Tests unitaires sur les schémas de validation express-validator

const express = require("express");
const request = require("supertest");
const { schemas, handleValidation } = require("../../middleware/validate");

function makeTestApp(schemaKeys) {
  const app = express();
  app.use(express.json());
  const validators = schemaKeys.flatMap(k => schemas[k]);
  app.post("/test", validators, handleValidation, (req, res) => res.json({ ok: true }));
  return app;
}

describe("ValidationService — createBooking", () => {
  const app = makeTestApp(["createBooking"]);

  function inDays(days) {
    const d = new Date();
    d.setDate(d.getDate() + days);
    return d.toISOString().split("T")[0];
  }

  function hasFieldError(res, field) {
    return Array.isArray(res.body.fields) && res.body.fields.some((entry) => entry.field === field);
  }

  const valid = {
    hairdresserId: "y", serviceId: "coupe",
    date: inDays(2), slot: "10:00", clientName: "Alice Dupont",
  };

  it("accepte un payload valide", async () => {
    const res = await request(app).post("/test").send(valid);
    expect(res.status).toBe(200);
  });

  it("rejette un serviceId invalide", async () => {
    const res = await request(app).post("/test").send({ ...valid, serviceId: "invisible" });
    expect(res.status).toBe(422);
    expect(hasFieldError(res, "serviceId")).toBe(true);
  });

  it("rejette un clientName avec chiffres", async () => {
    const res = await request(app).post("/test").send({ ...valid, clientName: "Alice123" });
    expect(res.status).toBe(422);
    expect(hasFieldError(res, "clientName")).toBe(true);
  });

  it("rejette un email malformé", async () => {
    const res = await request(app).post("/test").send({ ...valid, clientEmail: "pas-un-email" });
    expect(res.status).toBe(422);
    expect(hasFieldError(res, "clientEmail")).toBe(true);
  });

  it("accepte un email absent (facultatif)", async () => {
    const res = await request(app).post("/test").send(valid); // sans clientEmail
    expect(res.status).toBe(200);
  });

  it("rejette une date trop lointaine (> 14 jours)", async () => {
    const far = new Date();
    far.setDate(far.getDate() + 20);
    const res = await request(app).post("/test").send({ ...valid, date: far.toISOString().split("T")[0] });
    expect(res.status).toBe(422);
    expect(res.body.fields[0].message).toMatch(/14 jours/i);
  });
});

describe("ValidationService — login", () => {
  const app = makeTestApp(["login"]);

  it("accepte un PIN valide", async () => {
    const res = await request(app).post("/test").send({ hairdresserId: "y", pin: "1234" });
    expect(res.status).toBe(200);
  });

  it("rejette un hairdresserId inconnu", async () => {
    const res = await request(app).post("/test").send({ hairdresserId: "x", pin: "1234" });
    expect(res.status).toBe(422);
  });

  it("rejette un PIN à 5 chiffres", async () => {
    const res = await request(app).post("/test").send({ hairdresserId: "y", pin: "12345" });
    expect(res.status).toBe(422);
  });
});
