const noTauri = () => typeof window !== "undefined" && "__TAURI_INTERNALS__" in window;

/** Salva bytes; no desktop usa o diálogo nativo, na web baixa o arquivo. */
export async function salvarArquivo(nome: string, dados: Uint8Array | string, tipo: string): Promise<boolean> {
  const bytes = typeof dados === "string" ? new TextEncoder().encode(dados) : dados;
  if (noTauri()) {
    const { save } = await import("@tauri-apps/plugin-dialog");
    const { writeFile } = await import("@tauri-apps/plugin-fs");
    const caminho = await save({ defaultPath: nome });
    if (!caminho) return false;
    await writeFile(caminho, bytes);
    return true;
  }
  const url = URL.createObjectURL(new Blob([bytes as BlobPart], { type: tipo }));
  const a = document.createElement("a");
  a.href = url;
  a.download = nome;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
  return true;
}
