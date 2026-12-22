// data.js — base de respostas do Chatbot Pessoal
//
// Cada item da lista tem:
//   - gatilhos: frases curtas que ativam a resposta. Maiúsculas, acentos e
//     pontuação não importam: o texto é normalizado antes de comparar.
//   - resposta: uma string (resposta fixa) ou uma função (resposta calculada
//     na hora, como moeda, dado, data...).
//
// Este formato é o "contrato" da base de respostas. No futuro, o arquivo
// importado pelo usuário (Word ou PDF) será convertido para esta mesma
// estrutura, e o resto do app não precisará mudar.

export const respostas = [
  {
    gatilhos: [
      "oi",
      "olá",
      "e aí",
      "bom dia",
      "boa tarde",
      "boa noite",
      "hello",
    ],
    resposta:
      'Oi! Eu sou o chatbot pessoal do Danilo. Digite "ajuda" para ver o que eu sei fazer.',
  },
  {
    gatilhos: ["tudo bem", "tudo bom", "como você está", "como vai"],
    resposta: "Tudo ótimo por aqui, obrigado por perguntar! E com você?",
  },
  {
    gatilhos: ["quem é você", "o que você é", "seu nome", "qual é o seu nome"],
    resposta:
      "Sou um chatbot pessoal. Respondo com mensagens fixas e também aprendo com os arquivos PDF ou Word que você importar pelo menu.",
  },
  {
    gatilhos: [
      "ajuda",
      "help",
      "comandos",
      "o que você faz",
      "o que você sabe fazer",
    ],
    resposta:
      'Eu sei: jogar uma moeda ("cara ou coroa"), rolar um dado ("rolar dado"), dizer a data ("que dia é hoje"), dizer a hora ("que horas são"), sortear um número ("sortear número") e contar uma curiosidade ("curiosidade").\nE posso aprender mais: abra o menu e importe um PDF ou Word, que eu passo a responder sobre o conteúdo dele.',
  },
  {
    gatilhos: ["cara ou coroa", "moeda", "jogar uma moeda"],
    resposta: () => (Math.random() < 0.5 ? "Deu cara!" : "Deu coroa!"),
  },
  {
    gatilhos: ["dado", "rolar dado", "rolar um dado", "jogar dado"],
    resposta: () => {
      const numero = Math.floor(Math.random() * 6) + 1;
      return `Você tirou ${numero}.`;
    },
  },
  {
    gatilhos: ["que dia é hoje", "qual a data", "data de hoje", "que dia"],
    resposta: () => {
      const hoje = new Date().toLocaleDateString("pt-BR", {
        weekday: "long",
        day: "numeric",
        month: "long",
      });
      return `Hoje é ${hoje}.`;
    },
  },
  {
    gatilhos: ["que horas são", "que horas", "qual a hora", "horas"],
    resposta: () => {
      const agora = new Date().toLocaleTimeString("pt-BR", {
        hour: "2-digit",
        minute: "2-digit",
      });
      return `Agora são ${agora}.`;
    },
  },
  {
    gatilhos: [
      "sortear número",
      "número aleatório",
      "sortear",
      "sorteia um número",
    ],
    resposta: () => {
      const numero = Math.floor(Math.random() * 100) + 1;
      return `Sorteei o número ${numero} (de 1 a 100).`;
    },
  },
  {
    gatilhos: ["curiosidade", "me conta algo", "fato", "conta uma curiosidade"],
    resposta: () => {
      const curiosidades = [
        "O primeiro chatbot, o ELIZA, foi criado em 1966 no MIT.",
        "O JavaScript foi criado em apenas 10 dias, em 1995.",
        "O React foi criado no Facebook e lançado como código aberto em 2013.",
        "O primeiro bug de computador registrado foi uma mariposa de verdade, presa num computador em 1947.",
      ];
      const indice = Math.floor(Math.random() * curiosidades.length);
      return curiosidades[indice];
    },
  },
  {
    gatilhos: ["obrigado", "obrigada", "valeu", "brigado"],
    resposta: "De nada! Se precisar de mais alguma coisa, é só chamar.",
  },
  {
    gatilhos: ["tchau", "até mais", "até logo", "falou"],
    resposta: "Até mais! Volte sempre.",
  },
];

// Quando o bot não reconhece a mensagem
export const respostaPadrao =
  'Desculpa, ainda não entendi isso. Digite "ajuda" para ver o que eu sei fazer.';
