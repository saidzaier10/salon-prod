// backend/tests/routes/bookings.test.js
require("../helpers");
const request = require("supertest");
const express = require("express");
const { mockQuery, mockConnect, makeToken } = require("../helpers");

function makeApp() {
  const app = express();
  app.use(express.json());
  app.use("/api/bookings", require("../../routes/bookings"));
  app.use((err, req, res, _next) => res.status(err.status||500).json({ error: err.message }));
  return app;
}

const VALID_BOOKING = {
  hairdresserId: "y",
  serviceId:     "coupe",
  date:          (() => {
    const d = new Date();
    d.setDate(d.getDate() + 2);
    return d.toISOString().split("T")[0];
  })(),
  slot:          "10:00",
  clientName:    "Alice Dupont",
  clientPhone:   "0612345678",
  clientEmail:   "alice@test.com",
};

describe("POST /api/bookings", () => {
  let app;
  beforeEach(() => { app = makeApp(); });

  it("retourne 422 si clientName manquant", async () => {
    const { clientName, ...body } = VALID_BOOKING;
    const res = await request(app).post("/api/bookings").send(body);
    expect(res.status).toBe(422);
  });

  it("retourne 422 si serviceId invalide", async () => {
    const res = await request(app).post("/api/bookings").send({ ...VALID_BOOKING, serviceId: "waxing" });
    expect(res.status).toBe(422);
  });

  it("retourne 422 si date dans le passé", async () => {
    const res = await request(app).post("/api/bookings").send({ ...VALID_BOOKING, date: "2020-01-01" });
    expect(res.status).toBe(422);
  });

  it("retourne 409 si créneau non disponible", async () => {
    // BEGIN
    mockQuery.mockResolvedValueOnce({ rows: [] }); // BEGIN
    // Availability: créneau absent
    mockQuery.mockImplementation((sql) => {
      if (sql.includes("FOR UPDATE")) return Promise.resolve({ rows: [] });
      return Promise.resolve({ rows: [] });
    });
    mockConnect.mockReturnValueOnce({
      query: jest.fn()
        .mockResolvedValueOnce({}) // BEGIN
        .mockResolvedValueOnce({ rows: [] }) // availability — slot absent
        .mockResolvedValueOnce({}), // ROLLBACK
      release: jest.fn(),
    });
    const res = await request(app).post("/api/bookings").send(VALID_BOOKING);
    expect(res.status).toBe(409);
    expect(res.body.error).toMatch(/disponible/i);
  });

  it("crée un RDV et retourne 201 avec ref ATL-XXXXXX", async () => {
    const fakeAppt = {
      ref: "ATL-ABC123", status: "confirmed",
      hairdresser_id: "y", service_id: "coupe",
      date: VALID_BOOKING.date, slot: "10:00", client_name: "Alice Dupont",
      client_phone: "0612345678", client_email: "alice@test.com",
    };
    mockConnect.mockReturnValueOnce({
      query: jest.fn()
        .mockResolvedValueOnce({})                      // BEGIN
        .mockResolvedValueOnce({ rows: [{ "?column?": 1 }] }) // FOR UPDATE
        .mockResolvedValueOnce({ rows: [] })             // double-booking check
        .mockResolvedValueOnce({ rows: [] })             // ref uniqueness
        .mockResolvedValueOnce({ rows: [fakeAppt] })     // INSERT
        .mockResolvedValueOnce({}),                      // COMMIT
      release: jest.fn(),
    });
    mockQuery.mockResolvedValueOnce({ rows: [{ name: "Y" }] }); // hairdresser name for notif

    const res = await request(app).post("/api/bookings").send(VALID_BOOKING);
    expect(res.status).toBe(201);
    expect(res.body.ref).toBe("ATL-ABC123");
    expect(res.body.status).toBe("confirmed");
  });
});

describe("DELETE /api/bookings/:ref", () => {
  let app;
  beforeEach(() => { app = makeApp(); });

  it("retourne 422 si ref invalide", async () => {
    const res = await request(app).delete("/api/bookings/INVALID");
    expect(res.status).toBe(422);
  });

  it("retourne 404 si ref introuvable", async () => {
    mockQuery.mockResolvedValueOnce({ rows: [] });
    const res = await request(app).delete("/api/bookings/ATL-XY4Z92");
    expect(res.status).toBe(404);
  });

  it("retourne 409 si déjà annulé", async () => {
    mockQuery.mockResolvedValueOnce({ rows: [{ ref:"ATL-XY4Z92", status:"cancelled" }] });
    const res = await request(app).delete("/api/bookings/ATL-XY4Z92");
    expect(res.status).toBe(409);
  });

  it("retourne 403 si annulation trop tardive (< 2h)", async () => {
    const now = new Date();
    const soon = new Date(now.getTime() + 30 * 60_000); // dans 30 min
    const date = soon.toISOString().split("T")[0];
    const slot = `${String(soon.getHours()).padStart(2,"0")}:${String(soon.getMinutes()).padStart(2,"0")}`;
    mockQuery.mockResolvedValueOnce({ rows: [{ ref:"ATL-XY4Z92", status:"confirmed", date, slot, client_name:"Bob" }] });
    const res = await request(app).delete("/api/bookings/ATL-XY4Z92");
    expect(res.status).toBe(403);
    expect(res.body.error).toMatch(/impossible/i);
  });

  it("annule avec succès si dans les délais", async () => {
    const future = new Date();
    future.setHours(future.getHours() + 24);
    const date = future.toISOString().split("T")[0];
    const slot = "10:00";
    mockQuery
      .mockResolvedValueOnce({ rows: [{ ref:"ATL-XY4Z92", status:"confirmed", date, slot, client_name:"Bob" }] })
      .mockResolvedValueOnce({}); // UPDATE
    const res = await request(app).delete("/api/bookings/ATL-XY4Z92");
    expect(res.status).toBe(200);
    expect(res.body.ok).toBe(true);
  });
});

describe("PATCH /api/bookings/:ref/status (admin)", () => {
  let app;
  beforeEach(() => { app = makeApp(); });

  it("retourne 401 sans JWT", async () => {
    const res = await request(app).patch("/api/bookings/ATL-XY4Z92/status").send({ status: "done" });
    expect(res.status).toBe(401);
  });

  it("retourne 422 si statut invalide", async () => {
    const token = makeToken("y");
    const res = await request(app)
      .patch("/api/bookings/ATL-XY4Z92/status")
      .set("Authorization", `Bearer ${token}`)
      .send({ status: "pending" });
    expect(res.status).toBe(422);
  });

  it("marque un RDV comme terminé", async () => {
    const token = makeToken("y");
    mockQuery
      .mockResolvedValueOnce({ rows: [{ ref:"ATL-XY4Z92", status:"confirmed", hairdresser_id:"y" }] })
      .mockResolvedValueOnce({});
    const res = await request(app)
      .patch("/api/bookings/ATL-XY4Z92/status")
      .set("Authorization", `Bearer ${token}`)
      .send({ status: "done" });
    expect(res.status).toBe(200);
    expect(res.body.status).toBe("done");
  });
});
