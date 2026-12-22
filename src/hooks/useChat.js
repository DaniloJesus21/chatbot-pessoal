// useChat.js — estado e regras da conversa.
//
// Os componentes só desenham a tela; quem decide o que acontece quando uma
// mensagem é enviada é este hook.

import { useEffect, useRef, useState } from "react";

import { responder } from "../bot/gerarResposta";
import { mensagensIniciais } from "../mensagens";

// Tempo que o bot fica "digitando..." antes de responder
const ATRASO_RESPOSTA_MS = 900;

// Contador simples para ids únicos (não depende de crypto.randomUUID,
// que só funciona em HTTPS ou localhost)
let proximoId = 1;

function criarMensagem(texto, remetente) {
  return { id: `msg-${proximoId++}`, texto, remetente };
}

// conhecimento: documento importado ({ perguntas, trechos }) ou null
export function useChat(conhecimento = null) {
  const [mensagens, setMensagens] = useState(mensagensIniciais);
  const [botDigitando, setBotDigitando] = useState(false);
  const temporizador = useRef(null);

  // Se o componente sair da tela, cancela a resposta pendente
  useEffect(() => {
    return () => clearTimeout(temporizador.current);
  }, []);

  // Devolve true se a mensagem foi aceita (para o campo saber se limpa o texto)
  function enviarMensagem(texto) {
    const textoLimpo = texto.trim();

    if (textoLimpo === "" || botDigitando) {
      return false;
    }

    // Forma "updater": recebe a lista mais recente, mesmo que outro set
    // tenha acontecido antes deste render
    setMensagens((atuais) => [...atuais, criarMensagem(textoLimpo, "usuario")]);
    setBotDigitando(true);

    temporizador.current = setTimeout(() => {
      const resposta = criarMensagem(responder(textoLimpo, conhecimento), "bot");
      setMensagens((atuais) => [...atuais, resposta]);
      setBotDigitando(false);
    }, ATRASO_RESPOSTA_MS);

    return true;
  }

  // Volta a conversa ao início e cancela uma resposta pendente
  function limparConversa() {
    clearTimeout(temporizador.current);
    setMensagens(mensagensIniciais);
    setBotDigitando(false);
  }

  // Mensagem do bot que não responde a ninguém (ex.: aviso de importação)
  function avisar(texto) {
    setMensagens((atuais) => [...atuais, criarMensagem(texto, "bot")]);
  }

  return { mensagens, botDigitando, enviarMensagem, limparConversa, avisar };
}
