/**
 * Ponte para conectar o jogo (Grand Sertão Auto) à estação 92.5 FM hospedada no Render.
 * Uso:
 *   const radio = new Radio925Client("https://SEU-SERVICO.onrender.com");
 *   await radio.connect();
 *   radio.setPower(true);
 */
export class Radio925Client {
  constructor(baseUrl) {
    this.baseUrl = baseUrl.replace(/\/+$/, "");
    this.tracks = [];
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
    return data;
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

  playCurrent() {
    if (!this.tracks.length || !this.isOn) return;
    const track = this.tracks[this.index % this.tracks.length];
    this.audio.src = track.url;
    this.audio.play().catch(() => {});
    return track;
  }

  next() {
    if (!this.tracks.length) return;
    this.index = (this.index + 1) % this.tracks.length;
    return this.playCurrent();
  }
}
