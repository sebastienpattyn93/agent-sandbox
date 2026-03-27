import { describe, it, before, after, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { createServer } from "http";
import { existsSync, unlinkSync } from "fs";
import { join, dirname } from "path";
import { fileURLToPath } from "url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const DATA_FILE = join(__dirname, "..", "todos.json");

// Set test env before importing app
process.env.NODE_ENV = "test";
const { app } = await import("../index.js");

// Helper: run the app on a random port for testing
let server, baseUrl;

function authHeader(user = "Sebastien", pass = "demo") {
  return "Basic " + Buffer.from(`${user}:${pass}`).toString("base64");
}

async function req(method, path, body, auth = true) {
  const url = `${baseUrl}${path}`;
  const headers = { "Content-Type": "application/json" };
  if (auth) headers["Authorization"] = authHeader();
  const opts = { method, headers };
  if (body !== undefined) opts.body = JSON.stringify(body);
  const res = await fetch(url, opts);
  const text = await res.text();
  let json;
  try { json = JSON.parse(text); } catch { json = text; }
  return { status: res.status, body: json, headers: res.headers };
}

function cleanup() {
  if (existsSync(DATA_FILE)) unlinkSync(DATA_FILE);
}

before(async () => {
  cleanup();
  await new Promise((resolve) => {
    server = app.listen(0, () => {
      const { port } = server.address();
      baseUrl = `http://localhost:${port}`;
      resolve();
    });
  });
});

after(async () => {
  cleanup();
  await new Promise((resolve) => server.close(resolve));
});

beforeEach(() => {
  cleanup();
});

// ---------------------------------------------------------------------------
// Auth tests
// ---------------------------------------------------------------------------
describe("Authentication", () => {
  it("rejects requests without auth", async () => {
    const { status, headers } = await req("GET", "/todos", undefined, false);
    assert.equal(status, 401);
    assert.ok(headers.get("www-authenticate"));
  });

  it("rejects bad credentials", async () => {
    const url = `${baseUrl}/todos`;
    const res = await fetch(url, {
      headers: { Authorization: "Basic " + Buffer.from("bad:creds").toString("base64") },
    });
    assert.equal(res.status, 401);
  });

  it("accepts valid credentials", async () => {
    const { status } = await req("GET", "/todos");
    assert.equal(status, 200);
  });
});

// ---------------------------------------------------------------------------
// CRUD tests
// ---------------------------------------------------------------------------
describe("Todos CRUD", () => {
  it("GET /todos returns empty list initially", async () => {
    const { status, body } = await req("GET", "/todos");
    assert.equal(status, 200);
    assert.deepEqual(body, []);
  });

  it("POST /todos creates a todo", async () => {
    const { status, body } = await req("POST", "/todos", { title: "Buy groceries" });
    assert.equal(status, 201);
    assert.equal(body.id, 1);
    assert.equal(body.title, "Buy groceries");
    assert.equal(body.completed, false);
  });

  it("POST /todos rejects missing title", async () => {
    const { status } = await req("POST", "/todos", {});
    assert.equal(status, 400);
  });

  it("POST /todos rejects empty title", async () => {
    const { status } = await req("POST", "/todos", { title: "   " });
    assert.equal(status, 400);
  });

  it("GET /todos/:id returns a single todo", async () => {
    await req("POST", "/todos", { title: "Test item" });
    const { status, body } = await req("GET", "/todos/1");
    assert.equal(status, 200);
    assert.equal(body.title, "Test item");
  });

  it("GET /todos/:id returns 404 for missing todo", async () => {
    const { status } = await req("GET", "/todos/999");
    assert.equal(status, 404);
  });

  it("PUT /todos/:id updates title", async () => {
    await req("POST", "/todos", { title: "Old title" });
    const { status, body } = await req("PUT", "/todos/1", { title: "New title" });
    assert.equal(status, 200);
    assert.equal(body.title, "New title");
  });

  it("PUT /todos/:id marks completed", async () => {
    await req("POST", "/todos", { title: "Do thing" });
    const { status, body } = await req("PUT", "/todos/1", { completed: true });
    assert.equal(status, 200);
    assert.equal(body.completed, true);
  });

  it("PUT /todos/:id returns 404 for missing todo", async () => {
    const { status } = await req("PUT", "/todos/999", { title: "x" });
    assert.equal(status, 404);
  });

  it("DELETE /todos/:id removes a todo", async () => {
    await req("POST", "/todos", { title: "Delete me" });
    const { status, body } = await req("DELETE", "/todos/1");
    assert.equal(status, 200);
    assert.equal(body.title, "Delete me");

    const list = await req("GET", "/todos");
    assert.deepEqual(list.body, []);
  });

  it("DELETE /todos/:id returns 404 for missing todo", async () => {
    const { status } = await req("DELETE", "/todos/999");
    assert.equal(status, 404);
  });
});
