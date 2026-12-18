/** Contexto 2D mínimo que grava os desenhos como SVG (mesmo código de desenho do canvas). */
const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const n = (v: number) => (Math.round(v * 100) / 100).toString();

function cor(c: string): { c: string; a: number } {
  const m = /^rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)\s*(?:,\s*([\d.]+)\s*)?\)$/.exec(c.trim());
  if (m) return { c: `rgb(${Math.round(+m[1])},${Math.round(+m[2])},${Math.round(+m[3])})`, a: m[4] === undefined ? 1 : +m[4] };
  return { c, a: 1 };
}

export class ContextoSvg {
  fillStyle = "#000";
  strokeStyle = "#000";
  lineWidth = 1;
  lineCap = "butt";
  lineJoin = "miter";
  font = "10px sans-serif";
  textAlign = "start";
  textBaseline = "alphabetic";
  letterSpacing = "normal";
  globalAlpha = 1;
  imageSmoothingEnabled = true;
  imageSmoothingQuality = "low";
  private d = "";
  private partes: string[] = [];
  private medidor = document.createElement("canvas").getContext("2d")!;
  constructor(private largura: number, private altura: number) {}

  setTransform() {}
  beginPath() { this.d = ""; }
  moveTo(x: number, y: number) { this.d += `M${n(x)} ${n(y)}`; }
  lineTo(x: number, y: number) { this.d += `L${n(x)} ${n(y)}`; }
  quadraticCurveTo(cx: number, cy: number, x: number, y: number) { this.d += `Q${n(cx)} ${n(cy)} ${n(x)} ${n(y)}`; }
  arc(x: number, y: number, r: number) { this.d += `M${n(x - r)} ${n(y)}a${n(r)} ${n(r)} 0 1 0 ${n(2 * r)} 0a${n(r)} ${n(r)} 0 1 0 ${n(-2 * r)} 0z`; }
  roundRect(x: number, y: number, w: number, h: number, r: number) {
    const k = Math.min(r, w / 2, h / 2);
    this.d += `M${n(x + k)} ${n(y)}H${n(x + w - k)}A${n(k)} ${n(k)} 0 0 1 ${n(x + w)} ${n(y + k)}V${n(y + h - k)}A${n(k)} ${n(k)} 0 0 1 ${n(x + w - k)} ${n(y + h)}H${n(x + k)}A${n(k)} ${n(k)} 0 0 1 ${n(x)} ${n(y + h - k)}V${n(y + k)}A${n(k)} ${n(k)} 0 0 1 ${n(x + k)} ${n(y)}z`;
  }
  fillRect(x: number, y: number, w: number, h: number) {
    const f = cor(this.fillStyle);
    this.partes.push(`<rect x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}" fill="${f.c}" fill-opacity="${n(f.a * this.globalAlpha)}"/>`);
  }
  fill() {
    if (!this.d) return;
    const f = cor(this.fillStyle);
    this.partes.push(`<path d="${this.d}" fill="${f.c}" fill-opacity="${n(f.a * this.globalAlpha)}"/>`);
  }
  stroke() {
    if (!this.d) return;
    const s = cor(this.strokeStyle);
    this.partes.push(`<path d="${this.d}" fill="none" stroke="${s.c}" stroke-opacity="${n(s.a * this.globalAlpha)}" stroke-width="${n(this.lineWidth)}" stroke-linecap="${this.lineCap === "butt" ? "butt" : this.lineCap}" stroke-linejoin="${this.lineJoin === "miter" ? "miter" : this.lineJoin}"/>`);
  }
  measureText(t: string) { this.medidor.font = this.font; return this.medidor.measureText(t); }
  private texto(t: string, x: number, y: number, pintura: string) {
    const m = /(\d+(?:\.\d+)?)px\s+(.*)$/.exec(this.font);
    const tam = m ? +m[1] : 10;
    const fam = (m ? m[2] : "sans-serif").replace(/"/g, "'");
    const anc = this.textAlign === "center" ? "middle" : this.textAlign === "right" || this.textAlign === "end" ? "end" : "start";
    const dy = this.textBaseline === "middle" ? "0.35em" : "0";
    const ls = this.letterSpacing && this.letterSpacing !== "normal" ? ` letter-spacing="${esc(this.letterSpacing)}"` : "";
    this.partes.push(`<text x="${n(x)}" y="${n(y)}" dy="${dy}" font-size="${n(tam)}" font-family="${esc(fam)}"${ls} text-anchor="${anc}" ${pintura}>${esc(t)}</text>`);
  }
  fillText(t: string, x: number, y: number) {
    const f = cor(this.fillStyle);
    this.texto(t, x, y, `fill="${f.c}" fill-opacity="${n(f.a * this.globalAlpha)}"`);
  }
  strokeText(t: string, x: number, y: number) {
    const s = cor(this.strokeStyle);
    this.texto(t, x, y, `fill="none" stroke="${s.c}" stroke-opacity="${n(s.a * this.globalAlpha)}" stroke-width="${n(this.lineWidth)}" stroke-linejoin="round"`);
  }
  /** Imagem raster embutida (usada pela densidade). */
  imagem(dataUrl: string) {
    this.partes.push(`<image x="0" y="0" width="${this.largura}" height="${this.altura}" href="${dataUrl}"/>`);
  }
  toString() {
    return `<?xml version="1.0" encoding="UTF-8"?>\n<svg xmlns="http://www.w3.org/2000/svg" width="${this.largura}" height="${this.altura}" viewBox="0 0 ${this.largura} ${this.altura}">\n${this.partes.join("\n")}\n</svg>\n`;
  }
}
