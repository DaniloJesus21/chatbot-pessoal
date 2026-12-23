import { useEffect, useRef } from "react";

import IndicadorDigitando from "./IndicadorDigitando";
import Mensagem from "./Mensagem";
import MensagemErro from "./MensagemErro";

export default function ListaMensagem({ lista, aguardando, erro, aoTentarDeNovo }) {
  const listaRef = useRef(null);

  // Depois de cada mudança na lista (ou no "digitando...", ou num erro), rola até o fim.
  // Fica num efeito porque só depois do render o elemento novo existe na tela.
  useEffect(() => {
    const elemento = listaRef.current;
    elemento.scrollTo({ top: elemento.scrollHeight, behavior: "smooth" });
  }, [lista, aguardando, erro]);

  const dataAtual = new Date().toLocaleDateString("pt-BR", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  return (
    <div className="lista" ref={listaRef} role="log" aria-live="polite">
      <p className="lista-data">{dataAtual}</p>
      {lista.map((mensagem) => (
        <Mensagem
          key={mensagem.id}
          texto={mensagem.texto}
          remetente={mensagem.remetente}
        />
      ))}
      {aguardando && <IndicadorDigitando />}
      {erro && <MensagemErro mensagem={erro.mensagem} aoTentarDeNovo={aoTentarDeNovo} />}
    </div>
  );
}
