// Balão do bot avisando que a última pergunta falhou, com "Tentar de novo".
// A pergunta continua na conversa: nada do que o usuário escreveu se perde.
export default function MensagemErro({ mensagem, aoTentarDeNovo }) {
  return (
    <div className="mensagem bot erro" role="alert">
      <span className="mensagem-autor">Bot</span>
      <p>{mensagem}</p>
      <button type="button" className="botao-secundario botao-tentar" onClick={aoTentarDeNovo}>
        Tentar de novo
      </button>
    </div>
  );
}
