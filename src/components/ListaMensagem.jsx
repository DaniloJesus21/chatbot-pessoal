import Mensagem from "./Mensagem";

export default function ListaMensagem({ lista }) {
  const dataAtual = new Date().toLocaleDateString("pt-BR", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  return (
    <div className="lista">
      <p className="lista-data">{dataAtual}</p>
      {lista.map((mensagem) => (
        <Mensagem
          key={mensagem.id}
          texto={mensagem.texto}
          remetente={mensagem.remetente}
        />
      ))}
    </div>
  );
}
