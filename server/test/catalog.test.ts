// Même base locale jetable que orders.test.ts, mais dans une base distincte :
// les deux fichiers peuvent tourner en parallèle.
import assert from "node:assert/strict";
import { after, before, beforeEach, test } from "node:test";
import type { AddressInfo } from "node:net";
import type { Server } from "node:http";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import mongoose from "mongoose";

process.env.JWT_SECRET = "test-secret";

import { app } from "../src/app";
import { AdminUserModel } from "../src/models/AdminUser";
import { CategoryModel } from "../src/models/Category";
import { ProductModel } from "../src/models/Product";
import { PromoCodeModel } from "../src/models/PromoCode";

const uri = process.env.MONGO_TEST_CATALOG_URI ?? "mongodb://127.0.0.1:27018/electroshop_test_catalog";
let server: Server;
let base = "";
const token = jwt.sign({ sub: "admin", role: "admin" }, "test-secret");

before(async () => {
  // Ces tests vident la base : jamais ailleurs qu'en local.
  assert.match(uri, /^mongodb:\/\/(127\.0\.0\.1|localhost)[:/]/);
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 5000 });
  await CategoryModel.init();
  server = app.listen(0);
  base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
});

after(async () => {
  server?.close();
  await mongoose.disconnect();
});

beforeEach(async () => {
  await Promise.all([
    AdminUserModel.deleteMany({}),
    CategoryModel.deleteMany({}),
    ProductModel.deleteMany({}),
    PromoCodeModel.deleteMany({})
  ]);
});

async function call(method: string, path: string, body?: unknown, auth = true) {
  const res = await fetch(base + path, {
    method,
    headers: {
      "Content-Type": "application/json",
      ...(auth ? { Authorization: `Bearer ${token}` } : {})
    },
    body: body === undefined ? undefined : typeof body === "string" ? body : JSON.stringify(body)
  });
  const text = await res.text();
  return { status: res.status, body: text ? (JSON.parse(text) as any) : null };
}

const makeProduct = (over: Record<string, unknown> = {}) =>
  ProductModel.create({
    name: "Imprimante",
    brand: "Epson",
    description: "Wi-Fi",
    categoryId: new mongoose.Types.ObjectId(),
    price: 150000,
    oldPrice: 175000,
    stock: 5,
    images: [{ url: "https://example.com/a.jpg", label: "" }],
    ...over
  });

test("produit : l'ancien prix peut être retiré", async () => {
  const p = await makeProduct();
  const r = await call("PUT", `/api/products/${p._id}`, { oldPrice: null });
  assert.equal(r.status, 200);
  assert.equal((await ProductModel.findById(p._id))!.oldPrice, undefined);
});

test("produit : une modification partielle ne touche pas aux autres champs", async () => {
  const p = await makeProduct();
  assert.equal((await call("PUT", `/api/products/${p._id}`, { price: 140000 })).status, 200);
  const after = (await ProductModel.findById(p._id))!;
  assert.equal(after.price, 140000);
  assert.equal(after.brand, "Epson");
  assert.equal(after.description, "Wi-Fi");
  assert.equal(after.images.length, 1);
  assert.equal(after.stock, 5);
});

test("identifiant mal formé : 404 partout, jamais 500", async () => {
  for (const [method, path, body] of [
    ["GET", "/api/products/abc"],
    ["PUT", "/api/products/abc", { price: 1 }],
    ["DELETE", "/api/products/abc"],
    ["PUT", "/api/categories/abc", { name: "Audio" }],
    ["DELETE", "/api/categories/abc"],
    ["GET", "/api/orders/abc"],
    ["PUT", "/api/orders/abc/status", { status: "PAID" }]
  ] as [string, string, unknown?][]) {
    assert.equal((await call(method, path, body)).status, 404, `${method} ${path}`);
  }
});

test("recherche : les caractères spéciaux sont cherchés tels quels", async () => {
  await makeProduct({ name: "Écran 24 (IPS)" });
  await makeProduct({ name: "Souris" });
  const paren = await call("GET", `/api/products?search=${encodeURIComponent("(IPS")}`);
  assert.equal(paren.status, 200);
  assert.equal(paren.body.length, 1);
  assert.equal((await call("GET", `/api/products?search=${encodeURIComponent(".*")}`)).body.length, 0);
});

test("catégorie : renommer vers un nom déjà pris donne un message clair", async () => {
  await CategoryModel.create({ name: "Audio", slug: "audio" });
  const other = await CategoryModel.create({ name: "Son", slug: "son" });
  const r = await call("PUT", `/api/categories/${other._id}`, { name: "Audio" });
  assert.equal(r.status, 409);
  assert.doesNotMatch(r.body.message, /E11000/);
  // Se renommer soi-même (casse, accents) reste permis.
  assert.equal((await call("PUT", `/api/categories/${other._id}`, { name: "SON" })).status, 200);
});

test("connexion admin : seules des chaînes sont acceptées", async () => {
  await AdminUserModel.create({
    email: "admin@shop.local",
    passwordHash: await bcrypt.hash("motdepasse", 4)
  });
  const login = (body: unknown) => call("POST", "/api/auth/login", body, false);
  assert.equal((await login({ email: { $ne: null }, password: "x" })).status, 400);
  assert.equal((await login({ email: "admin@shop.local", password: { a: 1 } })).status, 400);
  assert.equal((await login({ email: "admin@shop.local", password: "faux" })).status, 401);
  assert.equal((await login({ email: "Admin@Shop.local", password: "motdepasse" })).status, 200);
});

test("code promo : une modification partielle ne le réactive pas", async () => {
  const promo = await PromoCodeModel.create({ code: "NOEL", type: "PERCENT", value: 10, active: false });
  assert.equal((await call("PUT", `/api/promo/${promo._id}`, { value: 15 })).status, 200);
  assert.equal((await PromoCodeModel.findById(promo._id))!.active, false);
});

test("requête illisible : 400, sans détail interne", async () => {
  const r = await call("POST", "/api/orders/lookup", "{pas du json", false);
  assert.equal(r.status, 400);
});

test("routes admin : fermées sans connexion", async () => {
  const id = String(new mongoose.Types.ObjectId());
  for (const [method, path] of [
    ["GET", "/api/orders"],
    ["GET", `/api/orders/${id}`],
    ["PUT", `/api/orders/${id}/status`],
    ["POST", "/api/products"],
    ["PUT", `/api/products/${id}`],
    ["DELETE", `/api/products/${id}`],
    ["POST", "/api/categories"],
    ["PUT", `/api/categories/${id}`],
    ["DELETE", `/api/categories/${id}`],
    ["GET", "/api/promo"],
    ["POST", "/api/promo"],
    ["PUT", `/api/promo/${id}`],
    ["DELETE", `/api/promo/${id}`],
    ["POST", "/api/upload"],
    ["GET", "/api/admin/stats"]
  ]) {
    const body = method === "GET" || method === "DELETE" ? undefined : {};
    assert.equal((await call(method, path, body, false)).status, 401, `${method} ${path}`);
  }
});
