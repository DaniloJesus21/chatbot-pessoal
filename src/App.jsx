import { useCallback, useEffect, useRef, useState } from "react";

import Cabecalho from "./components/Cabecalho";
import CampoMensagem from "./components/CampoMensagem";
import ListaMensagem from "./components/ListaMensagem";
import MenuLateral from "./components/MenuLateral";
import PainelConhecimento from "./components/PainelConhecimento";
import PerguntasSugeridas from "./components/PerguntasSugeridas";
import { PERGUNTAS_SUGERIDAS, documentoEmUso } from "./demo";
import { useChat } from "./hooks/useChat";
import { useConhecimento } from "./hooks/useConhecimento";
import { useMediaQuery } from "./hooks/useMediaQuery";

export default function App() {
  const { conhecimento, status, aviso, importar, remover } = useConhecimento();
  const {
    mensagens,
    aguardando,
    erro,
    enviarMensagem,
    tentarDeNovo,
    cancelar,
    limparConversa,
    avisar,
  } = useChat(conhecimento?.texto ?? null);

  const documento = documentoEmUso(conhecimento);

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

  async function importarArquivo(arquivo) {
    const novo = await importar(arquivo);
    if (novo) {
      avisar(`Li o documento "${novo.nome}". Agora respondo com base nele. Pode perguntar!`);
      fecharMenu(); // no celular, volta para o chat para ver o aviso
    }
  }

  function removerDocumento() {
    remover();
    avisar("Esqueci o documento importado. Voltei a usar o exemplo da barbearia.");
  }

  return (
    <>
      <MenuLateral aberto={gavetaAberta} ehDesktop={ehDesktop} aoFechar={fecharMenu}>
        <PainelConhecimento
          conhecimento={conhecimento}
          status={status}
          aviso={aviso}
          aoImportar={importarArquivo}
          aoRemover={removerDocumento}
        />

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
          aguardando={aguardando}
          documento={documento}
          mostrarBotaoMenu={!ehDesktop}
          menuAberto={gavetaAberta}
          aoAbrirMenu={() => setMenuAberto(true)}
          botaoMenuRef={botaoMenuRef}
        />
        <ListaMensagem
          lista={mensagens}
          aguardando={aguardando}
          erro={erro}
          aoTentarDeNovo={tentarDeNovo}
        />
        {/* As sugestões são sobre a barbearia: com outro documento, somem */}
        {documento.exemplo && (
          <PerguntasSugeridas
            perguntas={PERGUNTAS_SUGERIDAS}
            aoEscolher={enviarMensagem}
            aguardando={aguardando}
          />
        )}
        <CampoMensagem aoEnviar={enviarMensagem} aguardando={aguardando} aoCancelar={cancelar} />
      </main>
    </>
  );
}
