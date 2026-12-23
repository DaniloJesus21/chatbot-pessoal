// documentos.js — envia um arquivo ao back-end (POST /documentos) e recebe o texto dele.

import { ErroApi, chamarApi } from "./cliente";

// Mesmo limite do back-end (MAX_ARQUIVO_BYTES em backend/app/config.py)
export const MAX_ARQUIVO_MB = 5;
const TEMPO_LIMITE_MS = 60_000;

// Devolve { nome, texto, caracteres } (ou lança ErroApi).
// O arquivo vai direto no corpo do pedido; o nome vai na URL.
export async function enviarDocumento(arquivo, { sinal } = {}) {
  // Confere o tamanho antes de enviar: evita esperar o upload só para ouvir "não"
  if (arquivo.size > MAX_ARQUIVO_MB * 1024 * 1024) {
    throw new ErroApi(`O arquivo passa de ${MAX_ARQUIVO_MB} MB.`, "arquivo");
  }

  const dados = await chamarApi(`/documentos?nome=${encodeURIComponent(arquivo.name)}`, {
    method: "POST",
    headers: { "Content-Type": "application/octet-stream" },
    body: arquivo,
    sinal,
    tempoLimiteMs: TEMPO_LIMITE_MS,
    mensagem422: "Não consegui enviar esse arquivo.",
  });

  if (typeof dados?.texto !== "string") {
    throw new ErroApi("O servidor devolveu uma resposta inesperada.", "servidor");
  }
  return dados;
}
