// cliente.js — base comum de todas as chamadas ao back-end.
//
// O endereço vem da variável de ambiente VITE_API_URL (arquivo .env na raiz,
// ou as configurações do projeto na hospedagem). Sem ela, usamos o back-end local.

// Tira a barra do fim ("https://api.exemplo.com/" + "/chat" daria "//chat")
// e trata o valor vazio como ausente.
export function montarUrlApi(valor) {
  const limpo = (valor ?? "").trim().replace(/\/+$/, "");
  return limpo || "http://localhost:8000";
}

const URL_API = montarUrlApi(import.meta.env.VITE_API_URL);

// Erro com mensagem pronta para mostrar ao usuário.
// tipo: "cancelado" | "tempo" | "rede" | "servidor" | "arquivo"
export class ErroApi extends Error {
  constructor(mensagem, tipo) {
    super(mensagem);
    this.tipo = tipo;
  }
}

// Faz a requisição e devolve o JSON da resposta (ou lança ErroApi).
// sinal: AbortSignal para cancelar; tempoLimiteMs: quanto esperar no máximo;
// mensagem422: o que dizer quando o pedido não passa na validação do FastAPI
export async function chamarApi(caminho, { sinal, tempoLimiteMs, mensagem422, ...opcoes }) {
  const tempoEsgotado = AbortSignal.timeout(tempoLimiteMs);
  // Para a requisição no que acontecer primeiro: cancelamento ou tempo esgotado
  const sinais = sinal ? [sinal, tempoEsgotado] : [tempoEsgotado];

  let resposta;
  try {
    resposta = await fetch(`${URL_API}${caminho}`, { ...opcoes, signal: AbortSignal.any(sinais) });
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
    throw new ErroApi(mensagemDeErro(resposta.status, dados, mensagem422), "servidor");
  }
  return dados;
}

function mensagemDeErro(status, dados, mensagem422) {
  // Os erros do back-end vêm com uma mensagem pronta em "detail" (texto).
  if (typeof dados?.detail === "string") {
    return dados.detail;
  }
  // 422 do próprio FastAPI: "detail" é uma lista com os campos inválidos
  if (status === 422 && mensagem422) {
    return mensagem422;
  }
  return `O servidor teve um problema (erro ${status}). Tente de novo em instantes.`;
}
