// gerarResposta.js — a "inteligência" do bot.
//
// Funções puras: recebem texto, devolvem texto. Não sabem nada de React.
// É aqui que a fonte de respostas pode ser trocada no futuro (arquivo
// importado, IA...) sem mexer em nenhum componente.

import { respostas, respostaPadrao } from "../data.js";

// Deixa o texto num formato comparável:
// "Olá, TUDO bem?" -> "ola tudo bem"
export function normalizarTexto(texto) {
  return texto
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "") // remove acentos
    .replace(/[^a-z0-9\s]/g, " ") // pontuação vira espaço
    .replace(/\s+/g, " ") // espaços repetidos viram um só
    .trim();
}

// Verifica se o gatilho aparece como palavra(s) inteira(s) no texto.
// Os espaços nas pontas evitam falsos positivos: "oi" não casa com "oito".
function contemGatilho(textoNormalizado, gatilhoNormalizado) {
  return ` ${textoNormalizado} `.includes(` ${gatilhoNormalizado} `);
}

// Procura o item da base cujo gatilho aparece no texto.
// Se mais de um casar, vence o gatilho mais longo (o mais específico):
// em "oi, tudo bem?", "tudo bem" vence "oi".
export function encontrarItem(texto, base = respostas) {
  const textoNormalizado = normalizarTexto(texto);
  let melhorItem = null;
  let tamanhoMelhorGatilho = 0;

  for (const item of base) {
    for (const gatilho of item.gatilhos) {
      const gatilhoNormalizado = normalizarTexto(gatilho);
      if (
        gatilhoNormalizado.length > tamanhoMelhorGatilho &&
        contemGatilho(textoNormalizado, gatilhoNormalizado)
      ) {
        melhorItem = item;
        tamanhoMelhorGatilho = gatilhoNormalizado.length;
      }
    }
  }

  return melhorItem;
}

// A resposta pode ser fixa (string) ou calculada na hora (função)
function textoDaResposta(item) {
  return typeof item.resposta === "function" ? item.resposta() : item.resposta;
}

// Recebe o texto do usuário e devolve o texto da resposta do bot.
export function gerarResposta(texto, base = respostas, padrao = respostaPadrao) {
  const item = encontrarItem(texto, base);
  return item === null ? padrao : textoDaResposta(item);
}

// ---------------------------------------------------------------------------
// Busca em texto livre (trechos do documento importado)
// ---------------------------------------------------------------------------

// Palavras comuns que não ajudam a achar o assunto (já sem acento)
const PALAVRAS_COMUNS = new Set(
  `a o as os um uma uns umas de do da dos das em no na nos nas num numa por pelo pela
  para pra com sem e ou que qual quais quanto quanta quantos quantas quando onde como
  quem porque se me mim te ti voce voces vc vcs eu ele ela eles elas nos seu sua seus
  suas meu minha meus minhas isso isto esse essa este esta aquele aquela ao aos mais
  menos muito muita ja nao sim tem ter tenho ha sao foi ser estou esta estao era oi ola
  tudo bem sobre fala falar diga dizer gostaria saber quero queria pode poderia posso
  favor obrigado obrigada algo alguma algum coisa coisas vai vou fazer faz eh entao
  tambem ate agora hoje la aqui ai`.split(/\s+/),
);

// Palavras que indicam o assunto da pergunta: sem acento, sem as comuns e com
// pelo menos 3 letras.
export function palavrasRelevantes(texto) {
  const palavras = normalizarTexto(texto)
    .split(" ")
    .filter((palavra) => palavra.length >= 3 && !PALAVRAS_COMUNS.has(palavra));
  return [...new Set(palavras)];
}

// Duas palavras "casam" se forem iguais, se a menor (4+ letras) for o começo
// da maior ("abre" ~ "abrem") ou se começarem com as mesmas 5 letras
// ("horario" ~ "horarios").
function palavrasCasam(a, b) {
  if (a === b) {
    return true;
  }
  const [menor, maior] = a.length <= b.length ? [a, b] : [b, a];
  if (menor.length >= 4 && maior.startsWith(menor)) {
    return true;
  }
  return menor.length >= 5 && maior.slice(0, 5) === menor.slice(0, 5);
}

// Para perguntas do documento: primeiro tenta o gatilho exato; se não achar,
// aceita o gatilho cujas palavras importantes aparecem todas na mensagem,
// mesmo com outra flexão ou ordem. Ex.: gatilho "que horas abre" casa com
// "Que horas vocês abrem?". Vence o gatilho com mais palavras.
export function encontrarPergunta(texto, base) {
  const exato = encontrarItem(texto, base);
  if (exato) {
    return exato;
  }

  const termosTexto = palavrasRelevantes(texto);
  let melhor = null;
  let melhorTamanho = 0;

  for (const item of base) {
    for (const gatilho of item.gatilhos) {
      const termos = palavrasRelevantes(gatilho);
      const todosPresentes = termos.every((termo) =>
        termosTexto.some((palavra) => palavrasCasam(termo, palavra)),
      );
      if (termos.length > melhorTamanho && todosPresentes) {
        melhor = item;
        melhorTamanho = termos.length;
      }
    }
  }

  return melhor;
}

// Devolve o trecho que mais tem palavras em comum com a pergunta, ou null.
// Exige pelo menos 2 palavras em comum (ou 1, se a pergunta só tiver 1).
export function buscarTrecho(texto, trechos) {
  const termos = palavrasRelevantes(texto);
  if (termos.length === 0 || trechos.length === 0) {
    return null;
  }

  const minimo = Math.min(2, termos.length);
  let melhor = null;
  let melhorPontos = 0;
  let melhorDensidade = 0;

  for (const trecho of trechos) {
    const palavrasTrecho = palavrasRelevantes(trecho);
    const pontos = termos.filter((termo) =>
      palavrasTrecho.some((palavra) => palavrasCasam(termo, palavra)),
    ).length;
    // Desempate: trecho mais "focado" (menos palavras sobrando) vence
    const densidade = pontos / palavrasTrecho.length;

    if (
      pontos >= minimo &&
      (pontos > melhorPontos || (pontos === melhorPontos && densidade > melhorDensidade))
    ) {
      melhor = trecho;
      melhorPontos = pontos;
      melhorDensidade = densidade;
    }
  }

  return melhor;
}

// ---------------------------------------------------------------------------
// Resposta final: documento importado primeiro, data.js como reserva
// ---------------------------------------------------------------------------

// conhecimento = { perguntas, trechos } vindo de um documento, ou null.
export function responder(texto, conhecimento = null) {
  if (!conhecimento) {
    return gerarResposta(texto);
  }

  // 1. Pergunta cadastrada no documento (Pergunta:/Resposta:)
  const doDocumento = encontrarPergunta(texto, conhecimento.perguntas);
  if (doDocumento) {
    return textoDaResposta(doDocumento);
  }

  // 2. Trecho do documento. Exceção: mensagens curtas que o data.js reconhece
  //    ("oi", "ajuda", "que horas são") ficam com o data.js, para uma única
  //    palavra parecida no documento não roubar a resposta.
  const doPadrao = encontrarItem(texto);
  if (palavrasRelevantes(texto).length >= 2 || doPadrao === null) {
    const trecho = buscarTrecho(texto, conhecimento.trechos);
    if (trecho) {
      return trecho;
    }
  }

  // 3. data.js e, por último, a resposta padrão
  return doPadrao ? textoDaResposta(doPadrao) : respostaPadrao;
}
