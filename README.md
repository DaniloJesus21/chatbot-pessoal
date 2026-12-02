# Chatbot Pessoal

Chatbot pessoal feito em React. A ideia é que cada pessoa tenha o seu próprio chatbot: hoje ele responde com respostas fixas, e no futuro vai responder com IA, com base em documentos enviados pelo usuário (por exemplo, o documento de uma barbearia ou de um restaurante) e no histórico de conversas.

## Motivação

Pequenos negócios, como barbearias, restaurantes e clínicas, respondem as mesmas perguntas o dia inteiro: horário de funcionamento, preços, endereço, como agendar. Muitos sites dessas empresas não têm nenhum atendimento automático, e quando têm, é um robô de menu que não entende o que o cliente escreve.

O Chatbot Pessoal nasce para resolver isso: um chatbot que o próprio dono do negócio alimenta com as informações da empresa e que responde os clientes em linguagem natural, a qualquer hora.

## Status

🚧 Em desenvolvimento — versão atual: **v0.1 (em andamento)**

## Tecnologias

- React
- CSS
- _(planejado)_ Back-end com FastAPI
- _(planejado)_ API de modelo de linguagem (Gemini, Groq, OpenAI ou Anthropic)

## Roadmap

### Fase 1 — Front-end em React

- [x] **v0.1 — Interface**
      Lista de mensagens, campo de texto e botão de enviar. Mensagens do usuário à direita e do bot à esquerda, com cores diferentes. Campo e botão fixos na parte de baixo.

- [ ] **v0.2 — Estado e respostas fixas**
      A mensagem enviada entra na lista e o bot responde com uma resposta fixa (ex.: "jogar uma moeda", "que dia é hoje?").

- [ ] **v0.3 — Experiência de uso**
      Enviar com Enter, limpar o campo após o envio, rolar automaticamente até a última mensagem e mostrar "digitando..." antes da resposta do bot.

- [ ] **v0.4 — Organização do código**
      Separar a interface em componentes reutilizáveis e isolar a lógica de resposta do bot, preparando o terreno para a IA.

### Fase 2 — Inteligência

- [ ] **v0.5 — Integração com IA**
      Back-end próprio que recebe a mensagem e consulta a API de um modelo de linguagem, substituindo as respostas fixas.

- [ ] **v0.6 — Respostas com base em documentos (RAG)**
      O usuário envia um documento e o bot responde de acordo com o conteúdo dele.

- [ ] **v0.7 — Memória do usuário**
      O bot passa a guardar contexto sobre o usuário e melhora as respostas conforme a interação.

### Fase 3 — Produto

- [ ] **v1.0 — Um chatbot por cliente**
      Cada cliente (barbearia, restaurante, etc.) tem o seu próprio chatbot, com seus documentos e configurações.

## Como rodar

```bash
npm install
npm run dev
```

## Autor

Danilo — estudante de Engenharia de Software.
