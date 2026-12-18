/** Grava a densidade de pixels (chunk pHYs) num PNG, para que Word, LaTeX e editores mostrem o tamanho real da figura. */
function crc32(b: Uint8Array): number {
  let c, crc = 0xffffffff;
  for (let i = 0; i < b.length; i++) {
    c = (crc ^ b[i]) & 0xff;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    crc = (crc >>> 8) ^ c;
  }
  return (crc ^ 0xffffffff) >>> 0;
}

export function definirDpi(png: Uint8Array, dpi: number): Uint8Array {
  const ppm = Math.round(dpi / 0.0254);
  // layout do chunk: 4 (tamanho) + 4 (tipo) + 9 (dados) + 4 (crc) = 21 bytes
  const chunk = new Uint8Array(21);
  const cv = new DataView(chunk.buffer);
  cv.setUint32(0, 9);
  chunk.set([0x70, 0x48, 0x59, 0x73], 4);
  cv.setUint32(8, ppm);
  cv.setUint32(12, ppm);
  chunk[16] = 1; // unidade: metro
  cv.setUint32(17, crc32(chunk.subarray(4, 17)));
  // insere logo depois do IHDR (8 de assinatura + 25 do IHDR); remove um pHYs anterior, se existir
  let pos = 33;
  const partes: Uint8Array[] = [png.subarray(0, 33)];
  while (pos + 12 <= png.length) {
    const len = new DataView(png.buffer, png.byteOffset + pos, 4).getUint32(0);
    const tipo = String.fromCharCode(...png.subarray(pos + 4, pos + 8));
    if (tipo !== "pHYs") partes.push(png.subarray(pos, pos + 12 + len));
    pos += 12 + len;
  }
  partes.splice(1, 0, chunk);
  const out = new Uint8Array(partes.reduce((s, p) => s + p.length, 0));
  let o = 0;
  for (const p of partes) { out.set(p, o); o += p.length; }
  return out;
}

/** Lê o pHYs de volta (usado nos testes). */
export function lerDpi(png: Uint8Array): number | null {
  let pos = 8;
  while (pos + 12 <= png.length) {
    const dv = new DataView(png.buffer, png.byteOffset + pos);
    const len = dv.getUint32(0);
    if (String.fromCharCode(...png.subarray(pos + 4, pos + 8)) === "pHYs") return Math.round(dv.getUint32(8) * 0.0254);
    pos += 12 + len;
  }
  return null;
}
