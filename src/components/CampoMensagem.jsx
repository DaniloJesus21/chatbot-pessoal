import { useState } from "react";

// Mesmo limite do back-end (MAX_PERGUNTA em backend/app/config.py)
const MAX_PERGUNTA = 500;

// O texto digitado é estado local: só este componente precisa dele enquanto
// o usuário digita. O pai só recebe o texto no momento do envio.
// Enquanto a resposta não chega, o botão vira "Cancelar".
export default function CampoMensagem({ aoEnviar, aguardando, aoCancelar }) {
  const [texto, setTexto] = useState("");

  // onSubmit fica no <form>: dispara tanto no clique do botão quanto no Enter
  function enviar(evento) {
    evento.preventDefault(); // impede o navegador de recarregar a página

    const aceita = aoEnviar(texto);
    if (aceita) {
      setTexto("");
    }
  }

  return (
    <form className="campo" onSubmit={enviar}>
      <input
        type="text"
        placeholder="Digite sua pergunta..."
        value={texto}
        maxLength={MAX_PERGUNTA}
        aria-label="Mensagem"
        onChange={(evento) => setTexto(evento.target.value)}
        autoFocus
      />
      {aguardando ? (
        <button type="button" className="campo-cancelar" onClick={aoCancelar}>
          Cancelar
        </button>
      ) : (
        <button type="submit" disabled={texto.trim() === ""}>
          Enviar
        </button>
      )}
    </form>
  );
}
