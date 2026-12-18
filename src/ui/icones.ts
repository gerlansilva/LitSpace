/** Ícones de traço (24×24), no estilo dos botões do VOSviewer Online. */
const tr = (d: string) => `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;

export const ICONES = {
  desfazer: tr('<path d="M9 14 4 9l5-5"/><path d="M4 9h10a6 6 0 0 1 0 12h-3"/>'),
  refazer: tr('<path d="m15 14 5-5-5-5"/><path d="M20 9H10a6 6 0 0 0 0 12h3"/>'),
  tabela: tr('<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 10h18M3 15h18M9 4v16"/>'),
  analises: tr('<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>'),
  clusters: tr('<circle cx="8" cy="8" r="4"/><circle cx="16.5" cy="9" r="3"/><circle cx="12" cy="17" r="3.5"/>'),
  ajuda: tr('<circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.7.4-1 .9-1 1.7M12 17h.01"/>'),
  metricas: tr('<path d="M4 4v16h16"/><path d="m7 15 4-4 3 3 5-6"/>'),
  exportar: tr('<path d="M12 3v12M7 10l5 5 5-5M4 20h16"/>'),
  imagem: tr('<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="1.6"/><path d="m21 16-5-5-8 8"/>'),
  vetor: tr('<path d="M5 19 19 5"/><rect x="3" y="17" width="4" height="4"/><rect x="17" y="3" width="4" height="4"/>'),
  rede: tr('<circle cx="6" cy="6" r="2.2"/><circle cx="18" cy="8" r="2.2"/><circle cx="12" cy="18" r="2.2"/><path d="m7.8 7 8.4.8M7 8l4 8M16.8 10l-3.6 6.2"/>'),
  tempo: tr('<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>'),
  densidade: tr('<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5.5"/><circle cx="12" cy="12" r="2"/>'),
  csv: tr('<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5M9 13h6M9 17h6"/>'),
  criar: tr('<circle cx="12" cy="12" r="9"/><path d="M12 8v8M8 12h8"/>'),
  abrir: tr('<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>'),
  comparar: tr('<rect x="3" y="5" width="11" height="11" rx="2"/><rect x="10" y="9" width="11" height="11" rx="2"/>'),
  inicio: tr('<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5h.01"/>'),
  painel: tr('<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M9 4v16"/>'),
  projeto: tr('<path d="M5 4h11l3 3v13H5z"/><path d="M8 4v5h7V4M8 20v-6h8v6"/>'),
};
