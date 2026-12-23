// conversa.js — regras da conversa como funções puras (sem React).
//
// O useChat guarda o estado com useReducer e usa estas funções para decidir
// como ele muda. Sem React aqui, dá para testar tudo com o Vitest direto.

import { mensagensIniciais } from "../mensagens";

// O back-end aceita até 10 mensagens de histórico, com até 1000 caracteres cada
const MAX_HISTORICO = 10;
const MAX_TEXTO_HISTORICO = 1000;

export const estadoInicial = {
  mensagens: mensagensIniciais,
  aguardando: false, // esperando a resposta da IA
  erro: null, // { mensagem, pergunta, historico } quando a última pergunta falhou
};

export function reduzirConversa(estado, acao) {
  switch (acao.tipo) {
    case "enviar":
      return {
        mensagens: [...estado.mensagens, { id: acao.id, texto: acao.texto, remetente: "usuario" }],
        aguardando: true,
        erro: null,
      };
    case "tentar_de_novo":
      return { ...estado, aguardando: true, erro: null };
    case "responder":
      return {
        ...estado,
        mensagens: [...estado.mensagens, { id: acao.id, texto: acao.texto, remetente: "bot" }],
        aguardando: false,
      };
    case "falhar":
      return { ...estado, aguardando: false, erro: acao.erro };
    case "avisar":
      // local: true = mensagem do app, não da IA (não vai no histórico)
      return {
        ...estado,
        mensagens: [
          ...estado.mensagens,
          { id: acao.id, texto: acao.texto, remetente: "bot", local: true },
        ],
      };
    case "limpar":
      return estadoInicial;
    default:
      throw new Error(`Ação desconhecida: ${acao.tipo}`);
  }
}

// Últimas mensagens da conversa no formato que o back-end espera
export function montarHistorico(mensagens) {
  return mensagens
    .filter((mensagem) => !mensagem.local)
    .slice(-MAX_HISTORICO)
    .map((mensagem) => ({
      papel: mensagem.remetente,
      texto: mensagem.texto.slice(0, MAX_TEXTO_HISTORICO),
    }));
}
