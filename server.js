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

function getTracks() {
  try {
    return fs
      .readdirSync(MUSIC_DIR)
      .filter((f) => /\.(mp3|ogg|wav|m4a)$/i.test(f))
      .sort((a, b) => a.localeCompare(b, "pt-BR"))
      .map((file) => ({
        file,
        url: `/musicas/${encodeURIComponent(file)}`
      }));
  } catch (_) {
    return [];
  }
}

app.get("/health", (_req, res) => {
  res.json({ ok: true, station: "92.5 FM", tracksCount: getTracks().length });
});

app.get("/api/station", (req, res) => {
  const tracks = getTracks();
  const baseUrl = `${req.protocol}://${req.get("host")}`;
  res.json({
    frequency: "92.5",
    band: "FM",
    name: "Rádio São Francisco 92.5 FM",
    hasTracks: tracks.length > 0,
    streamMode: tracks.length > 0 ? "playlist" : "static",
    tracks: tracks.map((t) => ({
      file: t.file,
      url: `${baseUrl}${t.url}`,
      path: t.url
    }))
  });
});

app.listen(PORT, () => {
  console.log(`92.5 FM Radio Server rodando na porta ${PORT}`);
});
