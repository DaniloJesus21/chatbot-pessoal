// useConhecimento.js — o documento que o bot usa para responder.
//
// O arquivo é enviado ao back-end, que devolve o texto extraído. O texto fica
// no estado do React (e no localStorage, para continuar valendo quando a
// pessoa fechar e abrir o app) e vai junto com cada pergunta.

import { useState } from "react";

import { ErroApi } from "../api/cliente";
import { enviarDocumento } from "../api/documentos";

const CHAVE = "chatbot-pessoal:conhecimento";
// Se o formato salvo mudar, aumente a versão: dados antigos são ignorados.
// Versão 2: guarda o texto puro (a versão 1 guardava perguntas e trechos).
const VERSAO = 2;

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

  // Devolve o documento novo, ou null se deu erro (o anterior continua valendo)
  async function importar(arquivo) {
    setStatus("carregando");
    setAviso("");

    try {
      const { texto } = await enviarDocumento(arquivo);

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
      if (!(erro instanceof ErroApi)) {
        console.error("Falha ao importar o arquivo:", erro);
      }
      setStatus("erro");
      setAviso(erro instanceof ErroApi ? erro.message : "Não consegui ler esse arquivo.");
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
