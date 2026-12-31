/**
 * Ponte para conectar o jogo (Grand Sertão Auto) à estação 92.5 FM hospedada no Render.
 * Suporta subpastas por cantor, listagem por artista e seleção de música específica via API.
 */
export class Radio925Client {
  constructor(baseUrl) {
    this.baseUrl = baseUrl.replace(/\/+$/, "");
    this.tracks = [];
    this.artists = [];
    this.index = 0;
    this.isOn = false;
    this.audio = new Audio();
    this.audio.crossOrigin = "anonymous";
    this.audio.loop = false;
    this.audio.addEventListener("ended", () => {
      if (this.isOn) this.next();
    });
  }

  async connect() {
    const res = await fetch(`${this.baseUrl}/api/station`, { cache: "no-store" });
    if (!res.ok) throw new Error("Falha ao consultar /api/station");
    const data = await res.json();
    this.tracks = Array.isArray(data.tracks) ? data.tracks : [];
    this.artists = Array.isArray(data.artists) ? data.artists : [];
    return data;
  }

  async getArtists(artistName = "") {
    const qs = artistName ? `?artist=${encodeURIComponent(artistName)}` : "";
    const res = await fetch(`${this.baseUrl}/api/artists${qs}`, { cache: "no-store" });
    if (!res.ok) throw new Error("Falha ao consultar /api/artists");
    return res.json();
  }

  async selectTrack({ index, artist, title, file } = {}) {
    const params = new URLSearchParams();
    if (index !== undefined && index !== null) params.set("index", String(index));
    if (artist) params.set("artist", artist);
    if (title) params.set("title", title);
    if (file) params.set("file", file);

    const res = await fetch(`${this.baseUrl}/api/tracks/select?${params.toString()}`, {
      cache: "no-store"
    });
    if (!res.ok) throw new Error("Música não encontrada na API");
    const data = await res.json();
    this.index = data.index;

    const existing = this.tracks.find((t) => t.index === data.index);
    if (!existing && data.track) {
      this.tracks.push(data.track);
    }

    if (this.isOn) {
      this.playTrack(data.track);
    }
    return data.track;
  }

  setVolume(vol) {
    this.audio.volume = Math.max(0, Math.min(1, vol));
  }

  setPower(on) {
    this.isOn = Boolean(on);
    if (!this.isOn) {
      this.audio.pause();
      return;
    }
    if (this.tracks.length > 0) {
      this.playCurrent();
    }
  }

  getCurrentTrack() {
    if (!this.tracks.length) return null;
    return this.tracks[this.index % this.tracks.length];
  }

  playTrack(track) {
    if (!track || !this.isOn) return null;
    this.audio.src = track.url;
    this.audio.play().catch(() => {});
    return track;
  }

  playCurrent() {
    const track = this.getCurrentTrack();
    if (!track || !this.isOn) return null;
    return this.playTrack(track);
  }

  next() {
    if (!this.tracks.length) return null;
    this.index = (this.index + 1) % this.tracks.length;
    return this.playCurrent();
  }
}
