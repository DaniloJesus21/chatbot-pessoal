export default function Cabecalho({ botDigitando, mostrarBotaoMenu, menuAberto, aoAbrirMenu, botaoMenuRef }) {
  return (
    <header className="cabecalho">
      {mostrarBotaoMenu && (
        <button
          type="button"
          className="botao-icone"
          onClick={aoAbrirMenu}
          ref={botaoMenuRef}
          aria-label="Abrir menu"
          aria-expanded={menuAberto}
          aria-controls="menu-lateral"
        >
          <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
            <path
              d="M4 7h16M4 12h16M4 17h16"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
            />
          </svg>
        </button>
      )}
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
