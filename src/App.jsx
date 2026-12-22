import { useState } from "react";

import CampoMensagem from "./components/CampoMensagem";
import ListaMensagem from "./components/ListaMensagem";
import { gerarResposta } from "./bot/gerarResposta";
import { mensagensIniciais } from "./mensagens";

// Contador simples para ids únicos
let proximoId = 1;

function criarMensagem(texto, remetente) {
  return { id: `msg-${proximoId++}`, texto, remetente };
}

export default function App() {
  const [textoInput, setTextoInput] = useState("");
  const [mensagens, setMensagens] = useState(mensagensIniciais);

  const mensagemUsuario = (event) => {
    setTextoInput(event.target.value);
  };

  function enviarMensagem() {
    const textoLimpo = textoInput.trim();

    if (textoLimpo === "") {
      return;
    }

    // Usuário e bot entram juntos, num único array novo
    const doUsuario = criarMensagem(textoLimpo, "usuario");
    const doBot = criarMensagem(gerarResposta(textoLimpo), "bot");

    setMensagens([...mensagens, doUsuario, doBot]);
    setTextoInput("");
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
        <span className="cabecalho-status">online</span>
      </header>
      <ListaMensagem lista={mensagens} />
      <CampoMensagem
        valor={textoInput}
        aoDigitar={mensagemUsuario}
        aoEnviar={enviarMensagem}
      />
    </>
  );
}
