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

function getTracksWithUrl(baseUrl) {
  return scanMusicRecursive(MUSIC_DIR).map((t, index) => ({
    ...t,
    index,
    url: `${baseUrl}${t.path}`
  }));
}

function groupByArtist(tracks) {
  const map = new Map();
  for (const track of tracks) {
    if (!map.has(track.artist)) {
      map.set(track.artist, {
        artist: track.artist,
        count: 0,
        tracks: []
      });
    }
    const group = map.get(track.artist);
    group.tracks.push(track);
    group.count = group.tracks.length;
  }
  return Array.from(map.values());
}

app.get("/health", (_req, res) => {
  const tracks = scanMusicRecursive(MUSIC_DIR);
  res.json({ ok: true, station: "92.5 FM", tracksCount: tracks.length });
});

app.get("/api/station", (req, res) => {
  const baseUrl = `${req.protocol}://${req.get("host")}`;
  const tracks = getTracksWithUrl(baseUrl);
  const artists = groupByArtist(tracks);

  res.json({
    frequency: "92.5",
    band: "FM",
    name: "Rádio São Francisco 92.5 FM",
    hasTracks: tracks.length > 0,
    streamMode: tracks.length > 0 ? "playlist" : "static",
    artistNames: artists.map((a) => a.artist),
    artists,
    tracks
  });
});

app.get("/api/artists", (req, res) => {
  const baseUrl = `${req.protocol}://${req.get("host")}`;
  const tracks = getTracksWithUrl(baseUrl);
  const artists = groupByArtist(tracks);

  if (req.query.artist) {
    const q = String(req.query.artist).trim().toLowerCase();
    const match = artists.find((a) => a.artist.toLowerCase() === q) ||
      artists.find((a) => a.artist.toLowerCase().includes(q));
    if (!match) {
      return res.status(404).json({ ok: false, error: "Artista não encontrado" });
    }
    return res.json({ ok: true, artist: match });
  }

  res.json({
    ok: true,
    totalArtists: artists.length,
    totalTracks: tracks.length,
    artists
  });
});

app.get("/api/tracks/select", (req, res) => {
  const baseUrl = `${req.protocol}://${req.get("host")}`;
  const tracks = getTracksWithUrl(baseUrl);

  if (tracks.length === 0) {
    return res.status(404).json({
      ok: false,
      error: "Pasta musicas/ vazia",
      streamMode: "static"
    });
  }

  const { index, artist, title, file } = req.query;
  let selected = null;

  if (index !== undefined && index !== "") {
    const idx = Number(index);
    if (Number.isInteger(idx) && idx >= 0 && idx < tracks.length) {
      selected = tracks[idx];
    }
  } else {
    const artistQ = artist ? String(artist).trim().toLowerCase() : "";
    const titleQ = title ? String(title).trim().toLowerCase() : "";
    const fileQ = file ? String(file).trim().toLowerCase() : "";

    const pool = artistQ
      ? tracks.filter(
          (t) =>
            t.artist.toLowerCase() === artistQ ||
            t.artist.toLowerCase().includes(artistQ)
        )
      : tracks;

    if (fileQ) {
      selected =
        pool.find((t) => t.file.toLowerCase() === fileQ) ||
        pool.find((t) => t.file.toLowerCase().includes(fileQ)) ||
        null;
    } else if (titleQ) {
      selected =
        pool.find((t) => t.title.toLowerCase() === titleQ) ||
        pool.find((t) => t.title.toLowerCase().includes(titleQ)) ||
        pool.find((t) => t.label.toLowerCase().includes(titleQ)) ||
        null;
    } else if (artistQ && pool.length > 0) {
      selected = pool[0];
    }
  }

  if (!selected) {
    return res.status(404).json({ ok: false, error: "Música não encontrada" });
  }

  res.json({
    ok: true,
    index: selected.index,
    track: selected
  });
});

app.listen(PORT, () => {
  console.log(`92.5 FM Radio Server rodando na porta ${PORT}`);
});
