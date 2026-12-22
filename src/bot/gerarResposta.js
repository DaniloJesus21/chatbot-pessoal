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

// Recebe o texto do usuário e devolve o texto da resposta do bot.
export function gerarResposta(texto, base = respostas, padrao = respostaPadrao) {
  const item = encontrarItem(texto, base);

  if (item === null) {
    return padrao;
  }

  // A resposta pode ser fixa (string) ou calculada na hora (função)
  return typeof item.resposta === "function" ? item.resposta() : item.resposta;
}
