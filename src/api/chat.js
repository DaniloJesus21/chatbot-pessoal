// chat.js — única parte do front-end que conversa com o back-end.
//
// O endereço vem da variável de ambiente VITE_API_URL (arquivo .env na raiz).
// Sem ela, usamos o back-end local.

const URL_API = import.meta.env.VITE_API_URL ?? "http://localhost:8000";

// O back-end espera até 30 s pela IA; damos uma folga antes de desistir
export const TEMPO_LIMITE_MS = 40_000;

// Erro com mensagem pronta para mostrar ao usuário.
// tipo: "cancelado" | "tempo" | "rede" | "servidor"
export class ErroApi extends Error {
  constructor(mensagem, tipo) {
    super(mensagem);
    this.tipo = tipo;
  }
}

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
  const tempoEsgotado = AbortSignal.timeout(tempoLimiteMs);
  // Para a requisição no que acontecer primeiro: cancelamento ou tempo esgotado
  const sinais = sinal ? [sinal, tempoEsgotado] : [tempoEsgotado];

  let resposta;
  try {
    resposta = await fetch(`${URL_API}/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ pergunta, documento, historico }),
      signal: AbortSignal.any(sinais),
    });
  } catch {
    if (sinal?.aborted) {
      throw new ErroApi("Você cancelou a pergunta.", "cancelado");
    }
    if (tempoEsgotado.aborted) {
      throw new ErroApi("A resposta demorou demais. Tente de novo.", "tempo");
    }
    // fetch só falha assim quando não chega ao servidor (fora do ar, sem internet)
    throw new ErroApi(
      "Não consegui falar com o servidor. Verifique sua conexão e tente de novo.",
      "rede",
    );
  }

  const dados = await resposta.json().catch(() => null);

  if (!resposta.ok) {
    throw new ErroApi(mensagemDeErro(resposta.status, dados), "servidor");
  }
  if (typeof dados?.resposta !== "string") {
    throw new ErroApi("O servidor devolveu uma resposta inesperada.", "servidor");
  }
  return dados.resposta;
}

function mensagemDeErro(status, dados) {
  // 422: o pedido não passou na validação (o FastAPI devolve uma lista de detalhes)
  if (status === 422) {
    return "Não consegui enviar a pergunta: o texto ou o documento passou do tamanho permitido.";
  }
  // Os outros erros do back-end já vêm com uma mensagem pronta em "detail"
  if (typeof dados?.detail === "string") {
    return dados.detail;
  }
  return `O servidor teve um problema (erro ${status}). Tente de novo em instantes.`;
}
