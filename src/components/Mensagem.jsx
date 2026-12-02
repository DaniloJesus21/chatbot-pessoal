const NOMES = {
  usuario: "Você",
  bot: "Bot",
};

export default function Mensagem({ texto, remetente }) {
  const classe = remetente === "usuario" ? "mensagem user" : "mensagem bot";

  return (
    <div className={classe}>
      <span className="mensagem-autor">{NOMES[remetente]}</span>
      <p>{texto}</p>
    </div>
  );
}
