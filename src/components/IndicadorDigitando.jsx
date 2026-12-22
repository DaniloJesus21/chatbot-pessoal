// Balão do bot com três pontinhos animados enquanto a resposta não chega
export default function IndicadorDigitando() {
  return (
    <div className="mensagem bot">
      <span className="mensagem-autor">Bot</span>
      <p className="digitando">
        <span className="sr-only">O bot está digitando</span>
        <span className="digitando-ponto" aria-hidden="true" />
        <span className="digitando-ponto" aria-hidden="true" />
        <span className="digitando-ponto" aria-hidden="true" />
      </p>
    </div>
  );
}
