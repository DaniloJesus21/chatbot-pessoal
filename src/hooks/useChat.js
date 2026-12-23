// useChat.js — estado e regras da conversa.
//
// Os componentes só desenham a tela; quem decide o que acontece quando uma
// mensagem é enviada é este hook. As regras de como o estado muda ficam em
// bot/conversa.js (funções puras), e a chamada ao back-end em api/chat.js.

import { useEffect, useReducer, useRef } from "react";

import { perguntar } from "../api/chat";
import { estadoInicial, montarHistorico, reduzirConversa } from "../bot/conversa";

// Contador simples para ids únicos (não depende de crypto.randomUUID,
// que só funciona em HTTPS ou localhost)
let proximoId = 1;
const novoId = () => `msg-${proximoId++}`;

// documento: texto do negócio importado, ou null para usar o exemplo do back-end
export function useChat(documento = null) {
  const [estado, despachar] = useReducer(reduzirConversa, estadoInicial);
  // Controle da pergunta em andamento: permite cancelá-la
  const controleRef = useRef(null);

  // Se o componente sair da tela, cancela a pergunta pendente
  useEffect(() => () => controleRef.current?.abort(), []);

  async function pedirResposta(pergunta, historico) {
    const controle = new AbortController();
    controleRef.current = controle;

    try {
      const resposta = await perguntar({
        pergunta,
        documento,
        historico,
        sinal: controle.signal,
      });
      // Se a conversa foi limpa enquanto esperávamos, a resposta é descartada
      if (controleRef.current !== controle) return;
      despachar({ tipo: "responder", id: novoId(), texto: resposta });
    } catch (erro) {
      if (controleRef.current !== controle) return;
      despachar({
        tipo: "falhar",
        erro: { mensagem: erro.message, pergunta, historico },
      });
    } finally {
      if (controleRef.current === controle) {
        controleRef.current = null;
      }
    }
  }

  // Devolve true se a mensagem foi aceita (para o campo saber se limpa o texto)
  function enviarMensagem(texto) {
    const textoLimpo = texto.trim();
    if (textoLimpo === "" || estado.aguardando) {
      return false;
    }

    // O histórico é montado antes de a pergunta nova entrar na lista
    const historico = montarHistorico(estado.mensagens);
    despachar({ tipo: "enviar", id: novoId(), texto: textoLimpo });
    pedirResposta(textoLimpo, historico);
    return true;
  }

  // Reenvia a pergunta que falhou. A mensagem dela continua na lista.
  function tentarDeNovo() {
    if (!estado.erro || estado.aguardando) return;
    const { pergunta, historico } = estado.erro;
    despachar({ tipo: "tentar_de_novo" });
    pedirResposta(pergunta, historico);
  }

  function cancelar() {
    controleRef.current?.abort();
  }

  // Volta a conversa ao início e descarta uma pergunta pendente
  function limparConversa() {
    const controle = controleRef.current;
    controleRef.current = null; // antes do abort: assim o erro de cancelamento é ignorado
    controle?.abort();
    despachar({ tipo: "limpar" });
  }

  // Mensagem do app que não responde a ninguém (ex.: aviso de importação)
  function avisar(texto) {
    despachar({ tipo: "avisar", id: novoId(), texto });
  }

  return {
    mensagens: estado.mensagens,
    aguardando: estado.aguardando,
    erro: estado.erro,
    enviarMensagem,
    tentarDeNovo,
    cancelar,
    limparConversa,
    avisar,
  };
}
