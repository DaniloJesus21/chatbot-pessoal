// Atalhos para testar o bot sem digitar: cada botão envia a pergunta.
// Ficam desativados enquanto a resposta anterior não chega.
export default function PerguntasSugeridas({ perguntas, aoEscolher, aguardando }) {
  return (
    <div className="sugestoes" role="group" aria-label="Perguntas sugeridas">
      {perguntas.map((pergunta) => (
        <button
          key={pergunta}
          type="button"
          className="sugestao"
          onClick={() => aoEscolher(pergunta)}
          disabled={aguardando}
        >
          {pergunta}
        </button>
      ))}
    </div>
  );
}
