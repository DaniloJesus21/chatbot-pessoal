import { useEffect, useRef } from "react";

// No celular é uma gaveta que abre por cima do chat.
// No desktop (1024px+) fica sempre visível como barra lateral.
export default function MenuLateral({ aberto, ehDesktop, aoFechar, children }) {
  const botaoFecharRef = useRef(null);
  const gaveta = !ehDesktop;

  // Ao abrir a gaveta: foco no botão de fechar e Esc fecha
  useEffect(() => {
    if (!aberto || !gaveta) {
      return;
    }

    botaoFecharRef.current.focus();

    function aoTeclar(evento) {
      if (evento.key === "Escape") {
        aoFechar();
      }
    }

    document.addEventListener("keydown", aoTeclar);
    return () => document.removeEventListener("keydown", aoTeclar);
  }, [aberto, gaveta, aoFechar]);

  return (
    <>
      {gaveta && aberto && (
        <div className="menu-fundo" onClick={aoFechar} aria-hidden="true" />
      )}
      <aside
        id="menu-lateral"
        className={`menu${aberto ? " aberto" : ""}`}
        aria-label="Menu"
        inert={gaveta && !aberto}
      >
        <div className="menu-topo">
          <span className="menu-titulo">Menu</span>
          {gaveta && (
            <button
              type="button"
              className="botao-icone"
              onClick={aoFechar}
              ref={botaoFecharRef}
              aria-label="Fechar menu"
            >
              <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
                <path
                  d="M6 6l12 12M18 6L6 18"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                />
              </svg>
            </button>
          )}
        </div>
        <div className="menu-conteudo">{children}</div>
      </aside>
    </>
  );
}
