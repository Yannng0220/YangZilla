import express from "express";
import { createServer as createViteServer } from "vite";
import path from "path";
import fs from "fs";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const STATE_FILE = path.join(__dirname, "agents_state.json");

async function startServer() {
  const app = express();
  const PORT = 3000;

  // Minor hardening
  app.disable("x-powered-by");
  app.use(express.json({ limit: '50mb' }));

  // API to get agents state
  app.get("/api/agents", (req, res) => {
    if (fs.existsSync(STATE_FILE)) {
      try {
        const data = fs.readFileSync(STATE_FILE, "utf-8");
        return res.json(JSON.parse(data));
      } catch (error) {
        console.error("Error reading state file:", error);
        return res.status(500).json({ error: "Failed to read state" });
      }
    }
    res.json(null);
  });

  // API to save agents state
  app.post("/api/agents", (req, res) => {
    try {
      fs.writeFileSync(STATE_FILE, JSON.stringify(req.body, null, 2));
      res.json({ success: true });
    } catch (error) {
      console.error("Error saving state file:", error);
      res.status(500).json({ error: "Failed to save state" });
    }
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
