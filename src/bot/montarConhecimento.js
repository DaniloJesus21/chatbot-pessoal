// montarConhecimento.js — transforma o texto de um documento em conhecimento do bot.
//
// Função pura: texto entra, { perguntas, trechos } sai.
//
// 1. Blocos estruturados viram perguntas exatas (mesmo formato do data.js):
//      Pergunta: horário; que horas abre; funcionamento
//      Resposta: Abrimos de segunda a sábado, das 9h às 18h.
//    Os gatilhos são separados por ";". A resposta vai até a próxima linha em
//    branco ou até a próxima "Pergunta:".
// 2. Todo o resto vira trechos (parágrafos), usados para responder perguntas
//    livres com o parágrafo mais parecido.

const TAMANHO_MAXIMO_TRECHO = 600;

const REGEX_PERGUNTA = /^pergunta\s*:\s*(.*)$/i;
const REGEX_RESPOSTA = /^resposta\s*:\s*(.*)$/i;

export function montarConhecimento(texto) {
  const linhas = prepararLinhas(texto);
  const perguntas = [];
  const linhasLivres = [];

  let atual = null; // bloco Pergunta/Resposta em montagem
  let lendoResposta = false;

  function fecharBloco() {
    if (atual && atual.gatilhos.length > 0 && atual.linhasResposta.length > 0) {
      perguntas.push({
        gatilhos: atual.gatilhos,
        resposta: atual.linhasResposta.join("\n"),
      });
    }
    atual = null;
    lendoResposta = false;
  }

  for (const linha of linhas) {
    const pergunta = linha.match(REGEX_PERGUNTA);
    const resposta = linha.match(REGEX_RESPOSTA);

    if (pergunta) {
      fecharBloco();
      atual = { gatilhos: separarGatilhos(pergunta[1]), linhasResposta: [] };
    } else if (resposta && atual) {
      lendoResposta = true;
      if (resposta[1]) {
        atual.linhasResposta.push(resposta[1]);
      }
    } else if (linha === "") {
      // Linha em branco encerra a resposta (mas não uma pergunta ainda sem resposta)
      if (lendoResposta) {
        fecharBloco();
      }
      linhasLivres.push("");
    } else if (lendoResposta) {
      atual.linhasResposta.push(linha);
    } else if (atual) {
      // Pergunta com gatilhos em mais de uma linha
      atual.gatilhos.push(...separarGatilhos(linha));
    } else {
      linhasLivres.push(linha);
    }
  }
  fecharBloco();

  return { perguntas, trechos: montarTrechos(linhasLivres) };
}

// Normaliza quebras de linha e garante que "Pergunta:" e "Resposta:" comecem
// numa linha própria (no PDF elas às vezes chegam grudadas na mesma linha).
function prepararLinhas(texto) {
  return texto
    .replace(/\r\n?/g, "\n")
    .replace(/[ \t]+(pergunta|resposta)\s*:/gi, "\n$1:")
    .split("\n")
    .map((linha) => linha.replace(/\s+/g, " ").trim());
}

function separarGatilhos(texto) {
  return texto
    .split(/[;|]/)
    .map((gatilho) => gatilho.trim())
    .filter((gatilho) => gatilho !== "");
}

// Agrupa as linhas livres em parágrafos (separados por linha em branco).
// Títulos curtos são grudados no parágrafo seguinte, para dar contexto.
function montarTrechos(linhas) {
  const paragrafos = [];

  for (const bloco of linhas.join("\n").split(/\n\s*\n/)) {
    const linhasBloco = bloco.split("\n").filter((linha) => linha !== "");
    if (linhasBloco.length === 0) {
      continue;
    }
    // Título na primeira linha, colado no texto ("Sobre nós" + parágrafo)
    if (linhasBloco.length > 1 && pareceTitulo(linhasBloco[0])) {
      paragrafos.push(linhasBloco.shift());
    }
    paragrafos.push(linhasBloco.join(" "));
  }

  const trechos = [];
  let titulo = "";

  for (const paragrafo of paragrafos) {
    if (pareceTitulo(paragrafo)) {
      titulo = titulo ? `${titulo} — ${paragrafo}` : paragrafo;
      continue;
    }
    const comTitulo = titulo ? `${titulo}\n${paragrafo}` : paragrafo;
    trechos.push(...dividirTrecho(comTitulo));
    titulo = "";
  }

  if (titulo) {
    trechos.push(titulo); // título no fim do documento, sem texto depois
  }

  return trechos;
}

function pareceTitulo(paragrafo) {
  return paragrafo.length <= 60 && !/[.!?:]$/.test(paragrafo);
}

// Divide trechos longos em pedaços de até ~600 caracteres, sem cortar frases.
function dividirTrecho(trecho) {
  if (trecho.length <= TAMANHO_MAXIMO_TRECHO) {
    return [trecho];
  }

  const frases = trecho.match(/[^.!?]+[.!?]+["')\]]*\s*|[^.!?]+$/g) ?? [trecho];
  const pedacos = [];
  let atual = "";

  for (const frase of frases) {
    if (atual && (atual + frase).length > TAMANHO_MAXIMO_TRECHO) {
      pedacos.push(atual.trim());
      atual = "";
    }
    atual += frase;
  }
  if (atual.trim()) {
    pedacos.push(atual.trim());
  }

  return pedacos;
}
