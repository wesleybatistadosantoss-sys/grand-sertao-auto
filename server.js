const express = require("express");
const cors = require("cors");
const fs = require("fs");
const path = require("path");

const app = express();
const PORT = process.env.PORT || 3000;
const MUSIC_DIR = path.join(__dirname, "musicas");

if (!fs.existsSync(MUSIC_DIR)) {
  fs.mkdirSync(MUSIC_DIR, { recursive: true });
}

app.use(cors());
app.use(express.json());
app.use(express.static(__dirname));
app.use("/musicas", express.static(MUSIC_DIR));

function cleanTitle(filename) {
  return filename
    .replace(/\.(mp3|ogg|wav|m4a)$/i, "")
    .replace(/[_-]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function encodeRelPath(relParts) {
  return "/musicas/" + relParts.map((part) => encodeURIComponent(part)).join("/");
}

function scanMusicRecursive(dirPath, relParts = []) {
  let results = [];
  let entries = [];
  try {
    entries = fs.readdirSync(dirPath, { withFileTypes: true });
  } catch (_) {
    return results;
  }

  entries.sort((a, b) => a.name.localeCompare(b.name, "pt-BR"));

  for (const entry of entries) {
    const nextParts = [...relParts, entry.name];
    const fullPath = path.join(dirPath, entry.name);

    if (entry.isDirectory()) {
      results = results.concat(scanMusicRecursive(fullPath, nextParts));
    } else if (entry.isFile() && /\.(mp3|ogg|wav|m4a)$/i.test(entry.name)) {
      const artist = relParts.length > 0 ? relParts[0] : "92.5 FM";
      const folderPath = relParts.length > 0 ? relParts.join("/") : "";
      const title = cleanTitle(entry.name);
      const encodedPath = encodeRelPath(nextParts);

      results.push({
        file: entry.name,
        title,
        artist,
        folder: folderPath,
        label: relParts.length > 0 ? `${artist} - ${title}` : title,
        path: encodedPath
      });
    }
  }

  return results;
}

function getTracks() {
  return scanMusicRecursive(MUSIC_DIR);
}

app.get("/health", (_req, res) => {
  const tracks = getTracks();
  res.json({ ok: true, station: "92.5 FM", tracksCount: tracks.length });
});

app.get("/api/station", (req, res) => {
  const tracks = getTracks();
  const baseUrl = `${req.protocol}://${req.get("host")}`;
  const artists = [...new Set(tracks.map((t) => t.artist))];

  res.json({
    frequency: "92.5",
    band: "FM",
    name: "Rádio São Francisco 92.5 FM",
    hasTracks: tracks.length > 0,
    streamMode: tracks.length > 0 ? "playlist" : "static",
    artists,
    tracks: tracks.map((t) => ({
      ...t,
      url: `${baseUrl}${t.path}`
    }))
  });
});

app.listen(PORT, () => {
  console.log(`92.5 FM Radio Server rodando na porta ${PORT}`);
});
