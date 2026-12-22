export default function CampoMensagem({ valor, aoDigitar, aoEnviar }) {
  return (
    <form className="campo">
      <input
        type="text"
        placeholder="Digite sua mensagem..."
        value={valor}
        aria-label="Mensagem"
        onChange={aoDigitar}
      />
      <button
        onClick={(e) => {
          e.preventDefault();
          aoEnviar();
        }}
      >
        Enviar
      </button>
    </form>
  );
}
