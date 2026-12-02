export default function CampoMensagem() {
  return (
    <form className="campo">
      <input
        type="text"
        placeholder="Digite sua mensagem..."
        aria-label="Mensagem"
      />
      <button type="submit">Enviar</button>
    </form>
  );
}
