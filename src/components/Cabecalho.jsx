export default function Cabecalho({ botDigitando }) {
  return (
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
  );
}
