// Lancer avec une base MongoDB locale jetable :
//   docker run -d --rm -p 127.0.0.1:27018:27017 mongo:7
//   npm test
import assert from "node:assert/strict";
import { after, before, beforeEach, test } from "node:test";
import type { AddressInfo } from "node:net";
import type { Server } from "node:http";
import jwt from "jsonwebtoken";
import mongoose from "mongoose";

process.env.JWT_SECRET = "test-secret";
// Permet à chaque test de se présenter avec sa propre IP (voir clientIp.ts).
process.env.RENDER = "true";

import { app } from "../src/app";
import { OrderModel } from "../src/models/Order";
import { ProductModel } from "../src/models/Product";

const uri = process.env.MONGO_TEST_URI ?? "mongodb://127.0.0.1:27018/electroshop_test";
let server: Server;
let base = "";
let ip = 0;
const token = jwt.sign({ sub: "admin", role: "admin" }, "test-secret");

before(async () => {
  // Ces tests vident la base : jamais ailleurs qu'en local.
  assert.match(uri, /^mongodb:\/\/(127\.0\.0\.1|localhost)[:/]/);
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 5000 });
  server = app.listen(0);
  base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
});

after(async () => {
  server?.close();
  await mongoose.disconnect();
});

beforeEach(async () => {
  ip++;
  await Promise.all([OrderModel.deleteMany({}), ProductModel.deleteMany({})]);
});

async function call(method: string, path: string, body?: unknown, clientIp = `10.0.0.${ip}`) {
  const res = await fetch(base + path, {
    method,
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
      "CF-Connecting-IP": clientIp
    },
    body: body === undefined ? undefined : JSON.stringify(body)
  });
  return { status: res.status, body: (await res.json()) as any };
}

const makeProduct = (stock: number) =>
  ProductModel.create({ name: "Souris", categoryId: new mongoose.Types.ObjectId(), price: 5000, stock });

const stockOf = async (id: unknown) => (await ProductModel.findById(id))!.stock;

const orderFor = (productId: unknown, qty = 1, phone = "77 123 45 67") => ({
  customerName: "Awa",
  phone,
  shipping: "PICKUP",
  paymentMethod: "CASH_ON_SITE",
  items: [{ productId, qty }]
});

const setStatus = (id: string, status: string) => call("PUT", `/api/orders/${id}/status`, { status });

test("suivi : un motif ne révèle aucune commande, la vraie référence fonctionne", async () => {
  const p = await makeProduct(5);
  const order = (await call("POST", "/api/orders", orderFor(p._id))).body;
  const ref = order._id.slice(-8);

  for (const reference of ["....", "........", ".{8}", "[0-9A-F]{8}", ref.slice(-4)]) {
    const r = await call("POST", "/api/orders/lookup", { reference, phone: "771234567" });
    assert.equal(r.status, 404, reference);
  }
  for (const reference of [ref, ref.toUpperCase(), `# ${ref}`]) {
    const r = await call("POST", "/api/orders/lookup", { reference, phone: "+221 77 123 45 67" });
    assert.equal(r.status, 200, reference);
    assert.equal(r.body._id, order._id);
  }
  const other = await call("POST", "/api/orders/lookup", { reference: ref, phone: "770000000" });
  assert.equal(other.status, 404);
});

test("annulation : le stock revient une seule fois, et repart à la réactivation", async () => {
  const p = await makeProduct(5);
  const { _id } = (await call("POST", "/api/orders", orderFor(p._id, 3))).body;
  assert.equal(await stockOf(p._id), 2);

  await Promise.all([1, 2, 3, 4].map(() => setStatus(_id, "CANCELED")));
  assert.equal(await stockOf(p._id), 5);

  assert.equal((await setStatus(_id, "PENDING")).status, 200);
  assert.equal(await stockOf(p._id), 2);
  assert.equal((await setStatus(_id, "CANCELED")).status, 200);
  assert.equal(await stockOf(p._id), 5);

  await ProductModel.updateOne({ _id: p._id }, { stock: 1 });
  assert.equal((await setStatus(_id, "PENDING")).status, 409);
  assert.equal(await stockOf(p._id), 1);
  assert.equal((await OrderModel.findById(_id))!.status, "CANCELED");
});

test("ancienne commande annulée sans remise en stock : la réactiver ne touche pas au stock", async () => {
  const p = await makeProduct(5);
  const { _id } = (await call("POST", "/api/orders", orderFor(p._id, 2))).body;
  await OrderModel.updateOne({ _id }, { status: "CANCELED" });
  assert.equal((await setStatus(_id, "PENDING")).status, 200);
  assert.equal(await stockOf(p._id), 3);
});

test("fausses commandes : plafond d'articles par commande", async () => {
  const p = await makeProduct(50);
  assert.equal((await call("POST", "/api/orders", orderFor(p._id, 11))).status, 400);
  assert.equal(await stockOf(p._id), 50);
  assert.equal((await call("POST", "/api/orders", orderFor(p._id, 10))).status, 201);
});

test("fausses commandes : 3 en attente par téléphone, quel que soit le format", async () => {
  const p = await makeProduct(50);
  for (const phone of ["771234567", "77 123 45 67", "+221771234567"]) {
    assert.equal((await call("POST", "/api/orders", orderFor(p._id, 1, phone))).status, 201);
  }
  assert.equal((await call("POST", "/api/orders", orderFor(p._id))).status, 429);
  assert.equal(await stockOf(p._id), 47);

  await OrderModel.updateOne({}, { status: "PAID" });
  assert.equal((await call("POST", "/api/orders", orderFor(p._id))).status, 201);
});

test("fausses commandes : 10 par heure et par IP, sans gêner les autres clients", async () => {
  const p = await makeProduct(50);
  const phone = (i: number) => `7700000${String(i).padStart(2, "0")}`;
  assert.equal((await call("POST", "/api/orders", orderFor(p._id, 11))).status, 400);
  for (let i = 0; i < 10; i++) {
    assert.equal((await call("POST", "/api/orders", orderFor(p._id, 1, phone(i)))).status, 201);
  }
  assert.equal((await call("POST", "/api/orders", orderFor(p._id, 1, phone(10)))).status, 429);
  assert.equal(await stockOf(p._id), 40);
  assert.equal(
    (await call("POST", "/api/orders", orderFor(p._id, 1, phone(11)), "10.9.9.9")).status,
    201
  );
});
