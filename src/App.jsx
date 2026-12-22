import Cabecalho from "./components/Cabecalho";
import CampoMensagem from "./components/CampoMensagem";
import ListaMensagem from "./components/ListaMensagem";
import { useChat } from "./hooks/useChat";

export default function App() {
  const { mensagens, botDigitando, enviarMensagem } = useChat();

  return (
    <main className="chat">
      <Cabecalho botDigitando={botDigitando} />
      <ListaMensagem lista={mensagens} botDigitando={botDigitando} />
      <CampoMensagem aoEnviar={enviarMensagem} desabilitado={botDigitando} />
    </main>
  );
}
