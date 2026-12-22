export default function CampoMensagem({ valor, aoDigitar, aoEnviar, desabilitado }) {
  // onSubmit fica no <form>: dispara tanto no clique do botão quanto no Enter
  function enviar(evento) {
    evento.preventDefault(); // impede o navegador de recarregar a página
    aoEnviar();
  }

  return (
    <form className="campo" onSubmit={enviar}>
      <input
        type="text"
        placeholder="Digite sua mensagem..."
        value={valor}
        aria-label="Mensagem"
        onChange={aoDigitar}
        autoFocus
      />
      <button type="submit" disabled={desabilitado || valor.trim() === ""}>
        Enviar
      </button>
    </form>
  );
}
