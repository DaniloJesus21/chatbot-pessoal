// useConhecimento.js — o documento importado que o bot usa para responder.
//
// Guarda o texto do documento no localStorage, para continuar valendo quando
// a pessoa fechar e abrir o app de novo. O texto vai junto com cada pergunta.

import { useState } from "react";

import { ErroImportacao, extrairTexto } from "../importacao/extrairTexto";

const CHAVE = "chatbot-pessoal:conhecimento";
// Se o formato salvo mudar, aumente a versão: dados antigos são ignorados.
// Versão 2: guarda o texto puro (a versão 1 guardava perguntas e trechos).
const VERSAO = 2;
// Mesmo limite do back-end (MAX_DOCUMENTO em backend/app/config.py)
export const MAX_CARACTERES = 50_000;

function carregarSalvo() {
  try {
    const salvo = JSON.parse(localStorage.getItem(CHAVE));
    return salvo?.versao === VERSAO ? salvo : null;
  } catch {
    return null;
  }
}

export function useConhecimento() {
  const [conhecimento, setConhecimento] = useState(carregarSalvo);
  // "ocioso" | "carregando" | "sucesso" | "erro"
  const [status, setStatus] = useState("ocioso");
  const [aviso, setAviso] = useState("");

  // Devolve o documento novo, ou null se deu erro
  async function importar(arquivo) {
    setStatus("carregando");
    setAviso("");

    try {
      const texto = (await extrairTexto(arquivo)).trim();

      if (texto.length > MAX_CARACTERES) {
        throw new ErroImportacao(
          `O documento tem ${texto.length.toLocaleString("pt-BR")} caracteres. O limite é ${MAX_CARACTERES.toLocaleString("pt-BR")}: use um arquivo menor.`,
        );
      }

      const novo = {
        versao: VERSAO,
        nome: arquivo.name,
        importadoEm: new Date().toISOString(),
        texto,
      };

      let avisoSalvar = "";
      try {
        localStorage.setItem(CHAVE, JSON.stringify(novo));
      } catch {
        avisoSalvar =
          "O arquivo é grande demais para ficar salvo: ele vale até você recarregar a página.";
      }

      setConhecimento(novo);
      setStatus("sucesso");
      setAviso(avisoSalvar);
      return novo;
    } catch (erro) {
      if (!(erro instanceof ErroImportacao)) {
        console.error("Falha ao importar o arquivo:", erro);
      }
      setStatus("erro");
      setAviso(
        erro instanceof ErroImportacao
          ? erro.message
          : "Não consegui ler esse arquivo. Ele pode estar corrompido ou protegido por senha.",
      );
      return null;
    }
  }

  function remover() {
    localStorage.removeItem(CHAVE);
    setConhecimento(null);
    setStatus("ocioso");
    setAviso("");
  }

  return { conhecimento, status, aviso, importar, remover };
}
