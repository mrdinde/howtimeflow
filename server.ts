import express from "express";
import { createServer as createViteServer } from "vite";
import Database from "better-sqlite3";
import path from "path";
import multer from "multer";
import fs from "fs";

const app = express();
const PORT = 3000;

// Ensure uploads directory exists
const uploadsDir = path.join(process.cwd(), "uploads");
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir);
}

// Configure Multer for file uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, "uploads/");
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + "-" + Math.round(Math.random() * 1e9);
    cb(null, uniqueSuffix + path.extname(file.originalname));
  },
});
const upload = multer({ storage });

// Initialize Database
const db = new Database("diary.db");
db.exec(`
  CREATE TABLE IF NOT EXISTS entries (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    date TEXT NOT NULL, -- Format: YYYY-MM-DD
    content TEXT,
    mood TEXT,
    tags TEXT, -- JSON array of strings
    media TEXT, -- JSON array of objects {type: 'image'|'video', url: string}
    comments TEXT, -- JSON array of objects {text: string, date: string}
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(date)
  )
`);

app.use(express.json());
app.use("/uploads", express.static("uploads"));

// API Routes
app.get("/api/entries/by-date/:date", (req, res) => {
  const { date } = req.params; // Expecting MM-DD
  const [month, day] = date.split("-");
  const stmt = db.prepare("SELECT * FROM entries WHERE date LIKE ? ORDER BY date DESC");
  const entries = stmt.all(`%-${month}-${day}`);
  res.json(entries);
});

app.get("/api/entries", (req, res) => {
  const { q, tag } = req.query;
  let query = "SELECT * FROM entries";
  const params: any[] = [];

  if (q || tag) {
    query += " WHERE";
    const conditions: string[] = [];
    if (q) {
      conditions.push("content LIKE ?");
      params.push(`%${q}%`);
    }
    if (tag) {
      conditions.push("tags LIKE ?");
      params.push(`%${tag}%`);
    }
    query += " " + conditions.join(" AND ");
  }

  query += " ORDER BY date DESC";
  const stmt = db.prepare(query);
  const entries = stmt.all(...params);
  res.json(entries);
});

app.post("/api/upload", upload.array("files"), (req, res) => {
  const files = (req.files as Express.Multer.File[]).map((file) => ({
    type: file.mimetype.startsWith("video") ? "video" : "image",
    url: `/uploads/${file.filename}`,
  }));
  res.json({ files });
});

app.get("/api/entries/random", (req, res) => {
  const stmt = db.prepare("SELECT * FROM entries ORDER BY RANDOM() LIMIT 1");
  const entry = stmt.get();
  res.json(entry);
});

app.get("/api/media", (req, res) => {
  const stmt = db.prepare("SELECT date, media FROM entries WHERE media IS NOT NULL AND media != '[]'");
  const rows = stmt.all();
  const allMedia = rows.flatMap((row: any) => {
    const media = JSON.parse(row.media);
    return media.map((m: any) => ({ ...m, date: row.date }));
  });
  res.json(allMedia);
});

app.post("/api/entries", (req, res) => {
  const { date, content, mood, tags, media, comments } = req.body;
  
  const stmt = db.prepare(`
    INSERT INTO entries (date, content, mood, tags, media, comments) 
    VALUES (?, ?, ?, ?, ?, ?)
    ON CONFLICT(date) DO UPDATE SET 
      content=excluded.content, 
      mood=excluded.mood,
      tags=excluded.tags,
      media=excluded.media,
      comments=excluded.comments
  `);
  
  try {
    stmt.run(
      date, 
      content, 
      mood, 
      JSON.stringify(tags || []), 
      JSON.stringify(media || []),
      JSON.stringify(comments || [])
    );
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: (error as Error).message });
  }
});

app.get("/api/export", (req, res) => {
  try {
    const stmt = db.prepare("SELECT * FROM entries ORDER BY date DESC");
    const entries = stmt.all();
    
    const exportData = entries.map((e: any) => ({
      ...e,
      tags: JSON.parse(e.tags || '[]'),
      media: JSON.parse(e.media || '[]')
    }));

    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Content-Disposition', 'attachment; filename=howtimeflow_export.json');
    res.send(JSON.stringify(exportData, null, 2));
  } catch (error) {
    res.status(500).json({ error: (error as Error).message });
  }
});

async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(path.join(__dirname, "dist")));
    app.get("*", (req, res) => {
      res.sendFile(path.join(__dirname, "dist/index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
