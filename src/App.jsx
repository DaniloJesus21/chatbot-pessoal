import { useCallback, useEffect, useRef, useState } from "react";

import Cabecalho from "./components/Cabecalho";
import CampoMensagem from "./components/CampoMensagem";
import ListaMensagem from "./components/ListaMensagem";
import MenuLateral from "./components/MenuLateral";
import { useChat } from "./hooks/useChat";
import { useMediaQuery } from "./hooks/useMediaQuery";

export default function App() {
  const { mensagens, botDigitando, enviarMensagem, limparConversa } = useChat();

  const ehDesktop = useMediaQuery("(min-width: 1024px)");
  const [menuAberto, setMenuAberto] = useState(false);
  // No desktop o menu está sempre visível: a "gaveta" só existe no celular
  const gavetaAberta = menuAberto && !ehDesktop;

  const botaoMenuRef = useRef(null);
  const estavaAberta = useRef(false);

  const fecharMenu = useCallback(() => setMenuAberto(false), []);

  // Quando a gaveta fecha, o foco volta para o botão que a abriu
  useEffect(() => {
    if (estavaAberta.current && !gavetaAberta) {
      botaoMenuRef.current?.focus();
    }
    estavaAberta.current = gavetaAberta;
  }, [gavetaAberta]);

  function novaConversa() {
    limparConversa();
    fecharMenu();
  }

  return (
    <>
      <MenuLateral aberto={gavetaAberta} ehDesktop={ehDesktop} aoFechar={fecharMenu}>
        <section className="menu-secao">
          <h2>Conhecimento do bot</h2>
          <p className="menu-texto">
            O bot está usando as respostas padrão.
          </p>
        </section>

        <section className="menu-secao">
          <h2>Conversa</h2>
          <button type="button" className="botao-secundario" onClick={novaConversa}>
            Nova conversa
          </button>
        </section>
      </MenuLateral>

      {/* inert: com a gaveta aberta, o chat não recebe foco nem cliques */}
      <main className="chat" inert={gavetaAberta}>
        <Cabecalho
          botDigitando={botDigitando}
          mostrarBotaoMenu={!ehDesktop}
          menuAberto={gavetaAberta}
          aoAbrirMenu={() => setMenuAberto(true)}
          botaoMenuRef={botaoMenuRef}
        />
        <ListaMensagem lista={mensagens} botDigitando={botDigitando} />
        <CampoMensagem aoEnviar={enviarMensagem} desabilitado={botDigitando} />
      </main>
    </>
  );
}
