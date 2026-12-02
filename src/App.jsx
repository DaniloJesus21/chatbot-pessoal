import CampoMensagem from "./components/CampoMensagem";
import ListaMensagem from "./components/ListaMensagem";

export default function App() {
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
      <ListaMensagem />
      <CampoMensagem />
    </>
  );
}
