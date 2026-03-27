import express from "express";
import { readFileSync, writeFileSync, existsSync } from "fs";
import { join, dirname } from "path";
import { fileURLToPath } from "url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const DATA_FILE = join(__dirname, "todos.json");

// ---------------------------------------------------------------------------
// Data helpers — JSON file persistence
// ---------------------------------------------------------------------------
function loadTodos() {
  if (!existsSync(DATA_FILE)) return [];
  try {
    return JSON.parse(readFileSync(DATA_FILE, "utf-8"));
  } catch {
    return [];
  }
}

function saveTodos(todos) {
  writeFileSync(DATA_FILE, JSON.stringify(todos, null, 2));
}

function nextId(todos) {
  if (todos.length === 0) return 1;
  return Math.max(...todos.map((t) => t.id)) + 1;
}

// ---------------------------------------------------------------------------
// Express app
// ---------------------------------------------------------------------------
const app = express();
app.use(express.json());

// ---------------------------------------------------------------------------
// Basic Auth middleware
// ---------------------------------------------------------------------------
app.use((req, res, next) => {
  const auth = req.headers.authorization;
  if (!auth?.startsWith("Basic ")) {
    res.set("WWW-Authenticate", 'Basic realm="Demo"');
    return res.sendStatus(401);
  }
  const [user, pass] = Buffer.from(auth.slice(6), "base64")
    .toString()
    .split(":");
  const expectedPass = process.env.DEMO_PASSWORD ?? "demo";
  if (user !== "Sebastien" || pass !== expectedPass) {
    return res.sendStatus(401);
  }
  next();
});

// Warn if no DEMO_PASSWORD is set
if (!process.env.DEMO_PASSWORD) {
  console.warn(
    "WARNING: DEMO_PASSWORD env var is not set — using default password 'demo'."
  );
}

// ---------------------------------------------------------------------------
// Routes
// ---------------------------------------------------------------------------

// GET /todos — list all
app.get("/todos", (_req, res) => {
  res.json(loadTodos());
});

// POST /todos — create
app.post("/todos", (req, res) => {
  const { title } = req.body ?? {};
  if (!title || typeof title !== "string" || title.trim().length === 0) {
    return res.status(400).json({ error: "title is required and must be a non-empty string" });
  }

  const todos = loadTodos();
  const todo = { id: nextId(todos), title: title.trim(), completed: false };
  todos.push(todo);
  saveTodos(todos);
  res.status(201).json(todo);
});

// GET /todos/:id — get one
app.get("/todos/:id", (req, res) => {
  const id = Number(req.params.id);
  const todo = loadTodos().find((t) => t.id === id);
  if (!todo) return res.status(404).json({ error: "Todo not found" });
  res.json(todo);
});

// PUT /todos/:id — update
app.put("/todos/:id", (req, res) => {
  const id = Number(req.params.id);
  const todos = loadTodos();
  const idx = todos.findIndex((t) => t.id === id);
  if (idx === -1) return res.status(404).json({ error: "Todo not found" });

  const { title, completed } = req.body ?? {};
  if (title !== undefined) {
    if (typeof title !== "string" || title.trim().length === 0) {
      return res.status(400).json({ error: "title must be a non-empty string" });
    }
    todos[idx].title = title.trim();
  }
  if (completed !== undefined) {
    if (typeof completed !== "boolean") {
      return res.status(400).json({ error: "completed must be a boolean" });
    }
    todos[idx].completed = completed;
  }

  saveTodos(todos);
  res.json(todos[idx]);
});

// DELETE /todos/:id — delete
app.delete("/todos/:id", (req, res) => {
  const id = Number(req.params.id);
  const todos = loadTodos();
  const idx = todos.findIndex((t) => t.id === id);
  if (idx === -1) return res.status(404).json({ error: "Todo not found" });

  const [removed] = todos.splice(idx, 1);
  saveTodos(todos);
  res.json(removed);
});

// ---------------------------------------------------------------------------
// Start server
// ---------------------------------------------------------------------------
const PORT = process.env.PORT ?? 3000;

let server;
if (process.env.NODE_ENV !== "test") {
  server = app.listen(PORT, () => {
    console.log(`Todo API listening on http://localhost:${PORT}`);
  });
}

export { app };
