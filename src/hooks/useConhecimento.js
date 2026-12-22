// useConhecimento.js — o documento importado que o bot usa para responder.
//
// Guarda o conhecimento já processado no localStorage, para continuar
// valendo quando a pessoa fechar e abrir o app de novo.

import { useState } from "react";

import { montarConhecimento } from "../bot/montarConhecimento";
import { ErroImportacao, extrairTexto } from "../importacao/extrairTexto";

const CHAVE = "chatbot-pessoal:conhecimento";
// Se o formato salvo mudar no futuro, aumente a versão: dados antigos são ignorados
const VERSAO = 1;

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

  // Devolve o conhecimento novo, ou null se deu erro
  async function importar(arquivo) {
    setStatus("carregando");
    setAviso("");

    try {
      const texto = await extrairTexto(arquivo);
      const { perguntas, trechos } = montarConhecimento(texto);

      if (perguntas.length === 0 && trechos.length === 0) {
        throw new ErroImportacao("Não encontrei conteúdo aproveitável nesse arquivo.");
      }

      const novo = {
        versao: VERSAO,
        nome: arquivo.name,
        importadoEm: new Date().toISOString(),
        perguntas,
        trechos,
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
