import { useEffect, useRef, useState } from "react";

import CampoMensagem from "./components/CampoMensagem";
import ListaMensagem from "./components/ListaMensagem";
import { gerarResposta } from "./bot/gerarResposta";
import { mensagensIniciais } from "./mensagens";

// Tempo que o bot fica "digitando..." antes de responder
const ATRASO_RESPOSTA_MS = 900;

// Contador simples para ids únicos
let proximoId = 1;

function criarMensagem(texto, remetente) {
  return { id: `msg-${proximoId++}`, texto, remetente };
}

export default function App() {
  const [textoInput, setTextoInput] = useState("");
  const [mensagens, setMensagens] = useState(mensagensIniciais);
  const [botDigitando, setBotDigitando] = useState(false);
  const temporizador = useRef(null);

  // Se o componente sair da tela, cancela a resposta pendente
  useEffect(() => {
    return () => clearTimeout(temporizador.current);
  }, []);

  const mensagemUsuario = (event) => {
    setTextoInput(event.target.value);
  };

  function enviarMensagem() {
    const textoLimpo = textoInput.trim();

    if (textoLimpo === "" || botDigitando) {
      return;
    }

    // Forma "updater": recebe a lista mais recente, mesmo que outro set
    // tenha acontecido antes deste render
    setMensagens((atuais) => [...atuais, criarMensagem(textoLimpo, "usuario")]);
    setTextoInput("");
    setBotDigitando(true);

    temporizador.current = setTimeout(() => {
      const resposta = criarMensagem(gerarResposta(textoLimpo), "bot");
      setMensagens((atuais) => [...atuais, resposta]);
      setBotDigitando(false);
    }, ATRASO_RESPOSTA_MS);
  }

  return (
    <>
      <header className="cabecalho">
        <div className="cabecalho-logo" aria-hidden="true">
          CP
        </div>
        <div className="cabecalho-titulo">
          <h1>Chatbot Pessoal</h1>
        </div>
        <span className="cabecalho-status">
          {botDigitando ? "digitando..." : "online"}
        </span>
      </header>
      <ListaMensagem lista={mensagens} botDigitando={botDigitando} />
      <CampoMensagem
        valor={textoInput}
        aoDigitar={mensagemUsuario}
        aoEnviar={enviarMensagem}
        desabilitado={botDigitando}
      />
    </>
  );
}
