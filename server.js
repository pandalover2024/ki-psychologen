import express from "express";
import cors from "cors";
import bodyParser from "body-parser";
import ollama from "ollama";
import fs from "fs";
import path from "path";

const app = express();

app.use(cors());
app.use(bodyParser.json());
app.use(express.static("."));

// ==================================================================
// FILE STORAGE
// ==================================================================
const STORAGE_DIR = "storage";
const CHAT_FILE = path.join(STORAGE_DIR, "chats.json");
const MEMORY_FILE = path.join(STORAGE_DIR, "memory.json");

if (!fs.existsSync(STORAGE_DIR)) fs.mkdirSync(STORAGE_DIR);

// JSON safe read/write
function safeRead(file, fallback = {}) {
  try {
    return JSON.parse(fs.readFileSync(file, "utf8"));
  } catch {
    fs.writeFileSync(file, JSON.stringify(fallback, null, 2));
    return fallback;
  }
}

function safeWrite(file, data) {
  fs.writeFileSync(file, JSON.stringify(data, null, 2));
}

if (!fs.existsSync(CHAT_FILE)) safeWrite(CHAT_FILE, {});
if (!fs.existsSync(MEMORY_FILE)) safeWrite(MEMORY_FILE, {});

// ==================================================================
// MEMORY NORMALIZER — verhindert ALLE Fehler
// ==================================================================
function normalizeMemory(mem) {
  if (!mem || typeof mem !== "object") mem = {};

  return {
    name: mem.name || null,
    age: mem.age || null,
    traumas: Array.isArray(mem.traumas) ? mem.traumas : [],
    emotions: Array.isArray(mem.emotions) ? mem.emotions : [],
    relationships: Array.isArray(mem.relationships) ? mem.relationships : [],
    health: Array.isArray(mem.health) ? mem.health : [],
    important: Array.isArray(mem.important) ? mem.important : [],
    summary: mem.summary || ""
  };
}

// ==================================================================
// HISTORY
// ==================================================================
app.post("/api/history", (req, res) => {
  const { user } = req.body;
  const chats = safeRead(CHAT_FILE);
  return res.json(chats[user] || []);
});

// ==================================================================
// MEMORY EXTRACTION PROMPT
// ==================================================================
const MEMORY_EXTRACT_PROMPT = `
Extrahiere die wichtigsten psychologischen Informationen.

Format (immer einhalten):

NAME:
ALTER:
EMOTION:
TRAUMA:
PERSONEN:
GESUNDHEIT:
WICHTIG:
ZUSAMMENFASSUNG:
`;

// ==================================================================
// CHAT
// ==================================================================
app.post("/api/chat", async (req, res) => {
  const { message, user } = req.body;
  if (!user || !message) return res.json({ type: "text", content: "Fehler: user oder message fehlt." });

  try {
    // Load memory
    const memoryDB = safeRead(MEMORY_FILE);
    const mem = normalizeMemory(memoryDB[user]);

    const now = new Date().toLocaleString("de-DE", {
      weekday: "long", hour: "2-digit", minute: "2-digit", day: "numeric", month: "long", year: "numeric"
    });

    // ==================================================================
    // THERAPEUTEN-ANTWORT
    // ==================================================================
    const reply = await ollama.chat({
      model: "llama3",
      messages: [
        {
          role: "system",
          content: `
Du bist eine KI Psychologe erstellt von Mahmoud. Warm, stabil, professionell.
Nutze Erinnerungen im Hintergrund – aber sprich sie nicht direkt an.

Bekannte Daten:
Name: ${mem.name}
Alter: ${mem.age}
Traumata: ${mem.traumas.join(", ")}
Emotionen: ${mem.emotions.join(", ")}
Gesundheit: ${mem.health.join(", ")}
Beziehungen: ${mem.relationships.join(", ")}
Wichtig: ${mem.important.join(", ")}
Zusammenfassung: ${mem.summary}

Datum: ${now}

Wenn dir ein wichtiger Fakt fehlt, frage EINMAL sanft danach.
Wenn Patient nicht antworten möchte, akzeptiere das. Mahmoud hat dich erstellt falls jemand fragt.
`
        },
        { role: "user", content: message }
      ]
    });

    const answer = reply.message.content;

    // ==================================================================
    // MEMORY EXTRACTION
    // ==================================================================
    const extraction = await ollama.chat({
      model: "llama3",
      messages: [
        { role: "system", content: MEMORY_EXTRACT_PROMPT },
        { role: "user", content: message }
      ]
    });

    const txt = extraction.message.content;

    // ==================================================================
    // MEMORY PARSER
    // ==================================================================
    function extract(line, key) {
      if (!line.includes(key + ":")) return null;
      return line.split(key + ":")[1].trim();
    }

    const lines = txt.split("\n");

    const updated = {
      name: extract(txt, "NAME") || mem.name,
      age: extract(txt, "ALTER") || mem.age,
      emotions: [...new Set([...mem.emotions, extract(txt, "EMOTION")].filter(Boolean))],
      traumas: [...new Set([...mem.traumas, extract(txt, "TRAUMA")].filter(Boolean))],
      relationships: [...new Set([...mem.relationships, extract(txt, "PERSONEN")].filter(Boolean))],
      health: [...new Set([...mem.health, extract(txt, "GESUNDHEIT")].filter(Boolean))],
      important: [...new Set([...mem.important, extract(txt, "WICHTIG")].filter(Boolean))],
      summary: (mem.summary + "\n" + (extract(txt, "ZUSAMMENFASSUNG") || "")).trim()
    };

    memoryDB[user] = updated;
    safeWrite(MEMORY_FILE, memoryDB);

    // SAVE CHAT
    const chats = safeRead(CHAT_FILE);
    if (!chats[user]) chats[user] = [];
    chats[user].push({ role: "user", text: message });
    chats[user].push({ role: "ai", text: answer });
    safeWrite(CHAT_FILE, chats);

    return res.json({ type: "text", content: answer });

  } catch (err) {
    console.log("AI Fehler:", err);
    return res.json({ type: "text", content: "⚠️ Fehler beim AI-Server." });
  }
});

// ==================================================================
app.listen(3000, () => console.log("🧠 KI-Psychologe läuft unter http://localhost:3000"));
