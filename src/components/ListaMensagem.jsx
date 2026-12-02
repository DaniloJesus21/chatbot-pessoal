import Mensagem from "./Mensagem";

export default function ListaMensagem() {
  const mensagens = [
    {
      texto:
        "Oi! Vou fazer um chatbot pessoal em React, dividido em quatro features. Qual é a primeira?",
      remetente: "usuario",
      id: "1",
    },
    {
      texto:
        "A feature 1 é a interface: uma lista de mensagens, um campo de texto e um botão de enviar, com as mensagens do usuário e do bot visualmente diferentes.",
      remetente: "bot",
      id: "2",
    },
    {
      texto: "Interface pronta! Qual é a feature 2?",
      remetente: "usuario",
      id: "3",
    },
    {
      texto:
        "A feature 2 é o estado: a mensagem enviada entra na lista e o bot responde com uma resposta fixa.",
      remetente: "bot",
      id: "4",
    },
    {
      texto: "Já envio e recebo resposta. O que entra na feature 3?",
      remetente: "usuario",
      id: "5",
    },
    {
      texto:
        "A feature 3 é a experiência de uso: enviar com Enter, limpar o campo depois de enviar, rolar automaticamente até a última mensagem e mostrar um \"digitando...\" antes da resposta do bot.",
      remetente: "bot",
      id: "6",
    },
    {
      texto: "Ficou bem mais fluido! E a última feature?",
      remetente: "usuario",
      id: "7",
    },
    {
      texto:
        "A feature 4 é a organização: separar tudo em componentes reutilizáveis e deixar a lógica de resposta isolada, porque é ali que a IA vai entrar depois.",
      remetente: "bot",
      id: "8",
    },
  ];

  const dataAtual = new Date().toLocaleDateString("pt-BR", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  return (
    <div className="lista">
      <p className="lista-data">{dataAtual}</p>
      {mensagens.map((mensagem) => (
        <Mensagem
          key={mensagem.id}
          texto={mensagem.texto}
          remetente={mensagem.remetente}
        />
      ))}
    </div>
  );
}
