// chat.js — envia a pergunta ao back-end (POST /chat).

import { ErroApi, chamarApi } from "./cliente";

export { ErroApi };

// O back-end espera até 30 s pela IA; damos uma folga antes de desistir
export const TEMPO_LIMITE_MS = 40_000;

// Envia a pergunta e devolve o texto da resposta (ou lança ErroApi).
// documento: texto do negócio (null = exemplo do back-end)
// historico: [{ papel: "usuario" | "bot", texto }]
// sinal: AbortSignal para cancelar a pergunta
export async function perguntar({
  pergunta,
  documento = null,
  historico = [],
  sinal,
  tempoLimiteMs = TEMPO_LIMITE_MS,
}) {
  const dados = await chamarApi("/chat", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ pergunta, documento, historico }),
    sinal,
    tempoLimiteMs,
    mensagem422:
      "Não consegui enviar a pergunta: o texto ou o documento passou do tamanho permitido.",
  });

  if (typeof dados?.resposta !== "string") {
    throw new ErroApi("O servidor devolveu uma resposta inesperada.", "servidor");
  }
  return dados.resposta;
}
