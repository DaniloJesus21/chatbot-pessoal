# Chatbot Pessoal: features e mudanças

Registro das features e das mudanças feitas em cada uma.

> **Este arquivo é a fonte oficial da documentação.** O PDF `docs/chatbot-pessoal-features.pdf` é gerado a partir dele com `docs/gerar_pdf.py` (veja o fim do documento). Ao mudar o projeto, atualize primeiro este `.md`.

## Objetivo do projeto

Um chatbot em React, pensado primeiro para o celular, para **pequenos negócios** (barbearia, clínica, academia...). O dono envia um PDF ou Word com as informações da empresa, e os clientes fazem perguntas que o bot responde com base nesse documento.

**Estado atual (v0.5):** o bot responde com um conjunto fixo de mensagens (`data.js`) e, quando há um documento importado, procura a resposta no texto por **palavras-chave**. Essa busca por palavras é frágil (veja [Decisões que mudaram o rumo](#decisoes-que-mudaram-o-rumo)). Por isso, a busca está sendo trocada por um **modelo de IA** (Gemini), chamado por um back-end próprio. O back-end já existe (feature 7); a tela ainda não está ligada a ele (etapa 3).

## Resumo das features

| # | Feature | O que entrega | Versão / commits | Status |
|---|---|---|---|---|
| 1 | Interface | Lista de mensagens, campo de texto e botão de enviar; usuário e bot visualmente diferentes. | v0.1 · `b11cfa1` | Concluída |
| 2 | Estado e respostas | A mensagem enviada entra na lista e o bot responde usando o `data.js`. | v0.2 · `ecb2ed5` | Concluída |
| 3 | Experiência de uso | Enviar com Enter, limpar o campo, rolagem automática e indicador "digitando...". | v0.3 · `e2f48b0` | Concluída |
| 4 | Organização | Componentes reutilizáveis e lógica de resposta isolada (hook + funções puras). | v0.4 · `8526a46` | Concluída |
| 5 | Mobile first, menu e importação | Layout pensado para celular, menu lateral e importação de PDF, Word e .txt no navegador, com busca por palavras-chave. | v0.5 · `83a1899`, `14aa750`, `01f6997` | Concluída (a busca por palavras será substituída pela IA) |
| 6 | Testes automatizados e documentação | Vitest com testes do `gerarResposta`, documentação em Markdown e README atualizado. | Etapa 1 | Concluída |
| 7 | Back-end com IA | FastAPI com `POST /chat` respondendo com o Gemini, com base no texto de uma barbearia fictícia. | Etapa 2 · `e3d81b2`, `c2cbb93` | Concluída (falta conferir com a chave real) |
| 8 | React conectado ao back-end | `useChat` assíncrono, com carregamento, erro, tempo limite e "tentar de novo". | Etapa 3 | Próxima etapa |
| 9 | Upload de PDF e Word no back-end | `POST /documentos` extrai o texto; painel de upload no React. | Etapa 4 | Planejada |
| 10 | Demonstração | Barbearia de exemplo carregada e perguntas sugeridas clicáveis. | Etapa 5 | Planejada |
| 11 | Publicação | GitHub Actions, hospedagem gratuita e README final. | Etapa 6 | Planejada |

<a id="estrutura-do-codigo"></a>

## Estrutura do código

```text
chatbot-pessoal/
  index.html                    página única do Vite (viewport, fontes)
  package.json                  scripts: dev, build, lint, test, preview
  docs/
    chatbot-pessoal-features.md  esta documentação (fonte oficial)
    chatbot-pessoal-features.pdf cópia em PDF, gerada a partir do .md
    gerar_pdf.py                 script que gera o PDF
    requirements.txt             dependências Python do script do PDF
    img/                         capturas de tela usadas na documentação
    relatorios/                  relatório de cada etapa do plano
  backend/                      API em Python (FastAPI) que fala com o Gemini
    .env.example                variáveis necessárias (copiar para .env)
    requirements.txt            dependências para rodar
    requirements-dev.txt        + dependências de teste e lint
    pyproject.toml              configuração do pytest e do ruff
    app/
      main.py                   rotas /chat e /saude, CORS e limite por IP
      esquemas.py               formato e limites do pedido (Pydantic)
      prompt.py                 regras para o modelo + documento + conversa
      ia.py                     única parte que conhece o Gemini
      limite.py                 limite de perguntas por IP
      config.py                 lê as variáveis de ambiente
      documentos/barbearia.txt  texto da barbearia fictícia
    tests/                      testes com pytest (IA simulada)
  src/
    main.jsx                    ponto de entrada
    App.jsx                     monta a tela: menu, cabeçalho, lista e campo
    index.css                   estilos mobile first
    data.js                     respostas fixas (gatilhos + resposta)
    mensagens.js                mensagem de boas-vindas
    bot/
      gerarResposta.js          lógica pura: texto do usuário -> texto do bot
      gerarResposta.test.js     testes do gerarResposta (Vitest)
      montarConhecimento.js     texto do documento -> perguntas e trechos
    importacao/
      extrairTexto.js           lê PDF, Word e .txt no navegador
    hooks/
      useChat.js                estado da conversa e regras de envio
      useConhecimento.js        documento importado (salvo no navegador)
      useMediaQuery.js          avisa quando a tela vira desktop
    components/
      Cabecalho.jsx             botão de menu, logo, título e status
      MenuLateral.jsx           gaveta no celular, barra fixa no desktop
      PainelConhecimento.jsx    importar, ver e remover o documento
      ListaMensagem.jsx         lista com rolagem automática
      Mensagem.jsx              um balão de mensagem
      IndicadorDigitando.jsx    balão com três pontinhos animados
      CampoMensagem.jsx         campo de texto + botão (formulário)
    utils/
      plural.js                 "1 pergunta" / "2 perguntas"
```

<a id="decisoes-que-mudaram-o-rumo"></a>

## Decisões que mudaram o rumo

### Busca por palavras-chave → modelo de IA (decidido depois da v0.5)

**Problema.** O bot decide a resposta comparando palavras. Isso funciona para comandos curtos ("cara ou coroa"), mas falha com perguntas reais de clientes:

- **Sem documento importado**, "Que horas vocês abrem?" recebe **a hora atual**, porque casa com o gatilho "que horas" do `data.js`.
- **Com documento**, a v0.5 contorna o caso acima com uma comparação flexível ("abre" ~ "abrem"). Mas qualquer pergunta escrita com outras palavras ("Vocês funcionam de manhã?") cai na resposta padrão ou num parágrafo errado.
- O dono do negócio teria que escrever o documento num formato especial (`Pergunta:` / `Resposta:`) para ter respostas boas.

**Decisão.** Não converter mais o documento em gatilhos e respostas. O texto do documento será extraído e enviado, junto com a pergunta, para um **modelo de IA** chamado por um back-end próprio (FastAPI). O modelo será instruído a responder **só** com base no documento.

**Alternativas descartadas.**

- *Melhorar a busca por palavras* (sinônimos, radicais): cada regra nova resolve um caso e cria outro; nunca entende a pergunta de verdade.
- *Chamar a IA direto do navegador*: exporia a chave da API para qualquer visitante.
- *RAG com embeddings e banco vetorial*: resolve documentos grandes, mas é complexo demais para o objetivo atual (fora do escopo).

**O que acontece com o código da v0.5:** `montarConhecimento.js`, a busca por trechos em `gerarResposta.js`, `useConhecimento.js`, `extrairTexto.js` e as bibliotecas `mammoth` e `pdfjs-dist` serão removidos nas etapas 3 e 4, quando a IA e o upload pelo back-end os substituírem.

---

## Feature 1: Interface (v0.1)

### Objetivo e problema
Criar a base visual do chat, ainda sem comportamento: ver como a conversa vai parecer antes de programar a lógica.

### O que mudou
Commit `b11cfa1`. Arquivos:

- **Mensagem.jsx**: um balão com o nome do autor ("Você" ou "Bot") e o texto. A classe CSS muda conforme o remetente, alinhando o usuário à direita (azul) e o bot à esquerda.
- **ListaMensagem.jsx**: percorre o array de mensagens com `map` e mostra a data do dia no topo.
- **CampoMensagem.jsx**: campo de texto e botão Enviar.
- **index.css**: tema escuro com variáveis CSS (cores, fontes), layout em tela cheia com a lista rolável entre o cabeçalho e o campo.

Nesta versão as mensagens eram um array fixo dentro do componente de lista.

### Decisões
- **Tema com variáveis CSS** (`--accent`, `--surface`...): mudar uma cor num lugar muda o app inteiro. *Descartado:* cores repetidas em cada regra.
- **Componentes pequenos desde o início** (balão, lista, campo): cada um tem uma responsabilidade. *Descartado:* tudo dentro do `App.jsx`.

### Como funciona
O `App` desenha o cabeçalho, a lista e o campo. A lista recebe um array de objetos `{ id, texto, remetente }` e, para cada um, desenha um `<Mensagem>`. O `remetente` decide de que lado e com que cor o balão aparece.

### Como foi testado
Conferência visual no navegador (`npm run dev`). Não havia testes automatizados.

### Limitações
Só visual: enviar não fazia nada.

### Perguntas de entrevista
- **Por que usar `key` no `map`?** Para o React saber qual item é qual entre um render e outro e atualizar só o que mudou. Usamos o `id` da mensagem, que é único e não muda.
- **Por que variáveis CSS?** Centralizam cores e fontes; trocar o tema é mudar poucas linhas.

---

## Feature 2: Estado e respostas do bot (v0.2)

### Objetivo e problema
A mensagem enviada entra na lista e o bot responde com uma resposta fixa.

**O problema de partida:** o array de mensagens foi movido para `mensagens.js` e o botão fazia `push` nele. O dado mudava na memória, mas a tela não: o React só redesenha um componente quando o **estado** ou as **props** mudam, e uma variável comum de JavaScript não é observada por ele.

### O que mudou
Commit `ecb2ed5`. Arquivos: `App.jsx`, `CampoMensagem.jsx`, `ListaMensagem.jsx`, `data.js`, `mensagens.js`, `bot/gerarResposta.js` (novo).

| Mudança | Por quê |
|---|---|
| A lista de mensagens virou **estado** (`useState`), com `mensagens.js` como valor inicial. | Dado que muda e precisa aparecer na tela tem que ser estado. |
| O estado subiu para um ponto comum (hoje o hook `useChat`, usado pelo `App`). | A lista é lida pelo `ListaMensagem` e alterada pelo `CampoMensagem`, que são irmãos. Dados descem por props; o filho altera o estado chamando uma função recebida. |
| Novas mensagens entram num **array novo** (`[...atuais, nova]`), nunca com `push`. | O React compara referências: o mesmo array alterado não é detectado como mudança. |
| A mensagem é criada **dentro do handler de envio**, não no corpo do componente. | O corpo roda a cada render (a cada letra digitada); só o evento de envio deve criar mensagens. |
| Ids únicos gerados por um contador (`msg-1`, `msg-2`...). | O id vira a `key` do `map`; usuário e bot criados no mesmo envio não podem repetir id. |
| **data.js reestruturado**: de um objeto com chaves longas para uma lista de itens `{ gatilhos, resposta }`. | Na chave "oi olá ola e aí bom dia..." não dava para saber onde terminava uma frase. Comparando palavra a palavra, "e", "a" e "que" casariam com quase tudo. |
| Criado **bot/gerarResposta.js**. | Recebe o texto do usuário e devolve o texto do bot. |
| Removido `respostaVazia` do `data.js`. | Mensagens vazias são bloqueadas antes de chegar ao bot; o texto nunca era usado. |

### Decisões
- **Gatilho mais longo vence**: em "oi, tudo bem?" casam "oi" e "tudo bem"; o mais longo é o mais específico. *Descartado:* o primeiro que casar (dependeria da ordem do arquivo).
- **Palavras inteiras**: "oi" não pode casar com "oito". *Descartado:* `includes` simples.

### Como funciona
```js
// data.js: formato de cada item da base de respostas
{
  gatilhos: ["cara ou coroa", "moeda", "jogar uma moeda"],
  resposta: () => (Math.random() < 0.5 ? "Deu cara!" : "Deu coroa!"),
}
```

1. **Normaliza** o texto: minúsculas, sem acentos, pontuação vira espaço. "Olá, TUDO bem?" vira "ola tudo bem". Os gatilhos passam pelo mesmo processo.
2. **Procura gatilhos como palavras inteiras**: "oi" casa com "oi, tudo bem", mas não com "oito"; "hora" não casa com "agora".
3. **Vence o gatilho mais longo** (o mais específico).
4. Se a resposta for uma **função** (moeda, dado, data, hora...), ela é chamada na hora; se for texto, é devolvida como está.
5. Sem nenhum gatilho, devolve a **resposta padrão**, sugerindo digitar "ajuda".

### Como foi testado
Na época: script Node temporário, fora do repositório, com 15 casos (normalização, saudação, "OI, tudo bem?" escolhendo "tudo bem", "oito" não casando com "oi", "agora" não casando com "hora", data, hora, moeda variando entre cara e coroa, dado de 1 a 6, resposta padrão e base customizada). Todos passaram. Desde a feature 6, esses casos estão em `src/bot/gerarResposta.test.js` e rodam com `npm test`.

### Limitações
Só entende frases que contenham um gatilho cadastrado. "Que horas vocês abrem?" recebe a hora atual (veja [Decisões que mudaram o rumo](#decisoes-que-mudaram-o-rumo)).

### Perguntas de entrevista
- **Por que não usar `push` no estado?** O React detecta mudança comparando referências. `push` altera o mesmo array, então o React acha que nada mudou. Criando um array novo, ele percebe e redesenha.
- **O que é "subir o estado"?** Quando dois componentes irmãos precisam do mesmo dado, ele fica no pai comum. O pai passa o dado por props para quem lê e uma função para quem altera.

---

## Feature 3: Experiência de uso (v0.3)

### Objetivo e problema
Enviar com Enter, limpar o campo, rolar até a última mensagem e mostrar "digitando..." antes da resposta. Também corrigiu um bug que recarregava a página ao enviar.

### O que mudou
Commit `e2f48b0`. Arquivos: `App.jsx`, `CampoMensagem.jsx`, `ListaMensagem.jsx`, `IndicadorDigitando.jsx` (novo), `index.css`.

| Mudança | Detalhe |
|---|---|
| **Correção de bug**: `onSubmit` estava no `<button>`. | Esse evento só existe no `<form>`. O clique enviava o formulário e o navegador recarregava a página. Agora o `onSubmit` está no form, com `preventDefault()`. |
| Enviar com **Enter**. | Vem de graça com o `onSubmit` no form: Enter e clique passam pelo mesmo caminho. |
| **Limpar o campo** após enviar. | O campo é controlado (`value` ligado ao estado). Zerar o estado zera o campo. Só limpa se a mensagem foi aceita. |
| Botão **desabilitado** com campo vazio ou só espaços. | Usa `texto.trim() === ""`. Com o botão desabilitado, o Enter também não envia. |
| Foco automático no campo ao abrir (`autoFocus`). | O usuário já pode digitar sem clicar. |
| **Rolagem automática** até a última mensagem. | `useRef` aponta para a div da lista; um `useEffect` com dependências `[lista, botDigitando]` rola até `scrollHeight`. Fica num efeito porque só depois do render o balão novo existe na tela. |
| Indicador **"digitando..."**. | Ao enviar, o bot fica "digitando" por 900 ms: aparece um balão com três pontinhos animados e o status do cabeçalho muda de "online" para "digitando...". |
| Bloqueio de envio enquanto o bot digita. | Evita respostas fora de ordem. O usuário pode continuar digitando; o texto fica no campo até o bot responder. |
| Atualizações com a forma **updater** (`setMensagens(atuais => ...)`). | A resposta do bot chega 900 ms depois, num render posterior. O updater garante que ela seja adicionada à lista mais recente, não a uma cópia antiga. |
| Limpeza do temporizador ao desmontar. | O `useEffect` do hook cancela o `setTimeout` pendente se o componente sair da tela. |
| Acessibilidade. | Lista com `role="log"` e `aria-live` (leitores de tela anunciam mensagens novas), texto oculto "O bot está digitando" e animação desligada para quem prefere menos movimento. |

![Bot digitando](img/digitando.png)

*Bot "digitando..." logo após o envio: balão com pontinhos e status no cabeçalho. Captura feita no visual da v0.5.*

### Decisões
- **Atraso artificial de 900 ms**: sem ele, a resposta fixa aparecia instantaneamente e parecia falsa. Será removido na etapa 3, quando a espera for a da IA de verdade.
- **Bloquear envio durante a resposta** em vez de enfileirar mensagens: mais simples e evita respostas fora de ordem.

### Como funciona
O `<form onSubmit>` recebe o Enter e o clique. O handler cancela o recarregamento, entrega o texto ao hook e limpa o campo se o hook aceitar. O hook adiciona a mensagem do usuário, liga o "digitando" e agenda a resposta com `setTimeout`. Quando a lista muda, um efeito rola a lista até o fim.

### Como foi testado
Na época: 16 verificações automatizadas no navegador com Playwright, em script temporário fora do repositório. Todas passaram: abre com boas-vindas, botão desabilitado com campo vazio, foco no campo, envio por clique sem recarregar a página, campo limpo, "digitando..." no balão e no cabeçalho, resposta correta, envio com Enter, bloqueio durante a digitação do bot, bloqueio de mensagem só com espaços, rolagem até a última mensagem e nenhum erro no console.

### Limitações
O "digitando..." tem tempo fixo, não reflete trabalho real. Enquanto o bot "digita", não dá para enviar outra mensagem.

### Perguntas de entrevista
- **Por que a rolagem fica num `useEffect`?** O efeito roda depois que o React atualiza a tela. Antes disso o balão novo ainda não existe e o `scrollHeight` estaria desatualizado.
- **Para que serve a forma updater do `setState`?** A função recebe o valor mais recente do estado. Isso importa quando a atualização acontece depois (num `setTimeout`) e o valor capturado no render pode estar velho.

---

## Feature 4: Organização (v0.4)

### Objetivo e problema
Separar a tela em componentes reutilizáveis e deixar a lógica de resposta isolada, porque é ali que a fonte das respostas vai mudar no futuro.

### O que mudou
Commits `8526a46` (e `3e85c7a`, que removeu assets não usados do template). Arquivos: `hooks/useChat.js` (novo), `components/Cabecalho.jsx` (novo), `App.jsx`, `CampoMensagem.jsx`.

| Camada | Arquivo(s) | Responsabilidade |
|---|---|---|
| Dados | `data.js`, `mensagens.js` | O que o bot sabe responder e com o que a conversa começa. Sem lógica. |
| Lógica do bot | `bot/gerarResposta.js` | Funções puras: texto entra, texto sai. Não conhecem React. Recebem a base de respostas como parâmetro (o padrão é o `data.js`). |
| Estado da conversa | `hooks/useChat.js` | Guarda mensagens e "digitando", valida o envio, agenda a resposta do bot. Devolve `{ mensagens, botDigitando, enviarMensagem }` (na v0.5 ganhou `limparConversa` e `avisar`). |
| Tela | `components/*.jsx`, `App.jsx` | Só desenham o que recebem por props. Na v0.4 o `App` tinha 15 linhas; na v0.5 cresceu com o menu. |

### Decisões
- **`Cabecalho.jsx`** saiu de dentro do `App` para virar componente próprio, já que passou a mostrar um status que muda.
- **`IndicadorDigitando.jsx`** reaproveita as classes de balão do bot, então tem o mesmo visual sem CSS duplicado.
- **O texto digitado voltou a ser estado local do `CampoMensagem`.** Só ele precisa saber o texto enquanto o usuário digita; o hook recebe o texto apenas no envio (`aoEnviar(texto)`). Regra: o estado fica o mais perto possível de quem usa. *Descartado:* deixar o texto no `App`, o que redesenhava a tela inteira a cada letra.
- **Props com nomes de intenção**: `aoEnviar`, `desabilitado`, `botDigitando`, em vez de nomes de elementos HTML como `input` ou `button`.
- **`mensagens.js`** passou a começar com uma única mensagem de boas-vindas do bot, no lugar da conversa de exemplo sobre as features.

### Como funciona
```jsx
// App.jsx na v0.4: só monta a tela
export default function App() {
  const { mensagens, botDigitando, enviarMensagem } = useChat();
  return (
    <>
      <Cabecalho botDigitando={botDigitando} />
      <ListaMensagem lista={mensagens} botDigitando={botDigitando} />
      <CampoMensagem aoEnviar={enviarMensagem} desabilitado={botDigitando} />
    </>
  );
}
```

O hook `useChat` é uma função que usa `useState` e `useEffect` e devolve dados e funções. Os componentes não sabem *como* a resposta é gerada; só chamam `enviarMensagem`.

![Conversa longa](img/conversa-longa.png)

*Conversa longa: a lista rolou sozinha até a última resposta. Captura feita no visual da v0.5.*

### Como foi testado
Os mesmos 15 casos de lógica e 16 verificações de navegador da feature 3 rodaram de novo depois da reorganização. Todos passaram. Cada commit desta fase foi conferido com `npm run lint` e `npm run build`.

### Limitações
Sem testes automatizados no repositório até a feature 6.

### Perguntas de entrevista
- **O que é um custom hook e por que usar?** Uma função que começa com `use` e usa outros hooks. Tira estado e regras de dentro dos componentes, que ficam só com a tela; e dá para trocar a lógica sem mexer neles.
- **Por que funções puras para a lógica do bot?** Mesma entrada, mesma saída, sem depender de React. São fáceis de testar e de trocar (por exemplo, por uma chamada de IA).

---

## Feature 5: Mobile first, menu lateral e importação (v0.5)

### Objetivo e problema
O app passa a ser pensado primeiro para o celular e ganha um menu onde a pessoa importa um PDF ou Word; o conteúdo do arquivo vira conhecimento do bot. Entregue em três commits: layout (`83a1899`), menu (`14aa750`) e importação (`01f6997`). O commit `694a8f2` atualizou a documentação.

### O que mudou

**1. Layout mobile first** (`index.css`, `index.html`, `App.jsx`). O CSS foi reescrito com o **celular como base**. Os estilos sem media query valem para telas pequenas; o tablet (768px+) e o desktop (1024px+) só acrescentam o que muda.

- Altura em `100dvh`, que acompanha a barra do navegador do celular.
- Alvos de toque com no mínimo **44px** (botões, menu, dica do menu).
- Campo de texto com **16px**: abaixo disso o iOS dá zoom ao focar.
- Respeita as áreas seguras do iPhone (`env(safe-area-inset-*)`) com `viewport-fit=cover` no `index.html`.
- Balões ocupam até 85% da largura no celular e 72% no tablet; no desktop a conversa fica numa coluna centralizada de até 760px.

**2. Menu lateral** (`MenuLateral.jsx`, `Cabecalho.jsx`, `hooks/useMediaQuery.js`, `App.jsx`, `useChat.js`).

| Onde | Comportamento |
|---|---|
| Celular e tablet | Gaveta que desliza da esquerda, aberta pelo botão de menu do cabeçalho. Fecha com o botão de fechar, com Esc ou tocando no fundo escuro. Ao abrir, o foco vai para o botão de fechar; ao fechar, volta ao botão de menu. Enquanto está aberta, o chat fica `inert` (sem foco nem cliques). |
| Desktop (1024px+) | Barra lateral fixa de 300px, sempre visível. Os botões de abrir e fechar somem. |
| Conteúdo | Seção "Conhecimento do bot" (importar, documento ativo, remover, dica de formato) e botão "Nova conversa". |

O hook **useMediaQuery** diz ao React se a tela é de desktop, usando `useSyncExternalStore` com `matchMedia`.

**3. Importação de PDF, Word e .txt** (`importacao/extrairTexto.js`, `bot/montarConhecimento.js`, `bot/gerarResposta.js`, `hooks/useConhecimento.js`, `components/PainelConhecimento.jsx`, `utils/plural.js`, `data.js`; dependências `mammoth` e `pdfjs-dist`).

- **extrairTexto.js**: PDF com `pdfjs-dist`, Word (.docx) com `mammoth` e .txt direto. As duas bibliotecas são baixadas só na hora de importar (`import()` dinâmico), então o app continua leve ao abrir.
- No PDF, as linhas quebradas de um parágrafo são unidas de novo; espaço vertical grande vira novo parágrafo; linha curta (título) mantém a quebra.
- Erros com mensagem clara: PDF escaneado (sem texto), .doc antigo, formato não suportado e arquivo acima de 10 MB. Em caso de erro, o documento anterior continua valendo.

### Decisões
- **Celular como base do CSS** (mobile first): a maioria dos clientes de um pequeno negócio usa o celular. *Descartado:* adaptar o layout de desktop para baixo, que costuma deixar sobras e quebras.
- **Gaveta no celular, barra fixa no desktop**: no celular falta espaço; no desktop sobra. *Descartado:* menu sempre escondido, que esconde a função principal no desktop.
- **Leitura híbrida do documento** (perguntas exatas + trechos livres), escolhida para funcionar com qualquer arquivo. **Esta decisão foi revista**: a busca por palavras será substituída por IA (veja [Decisões que mudaram o rumo](#decisoes-que-mudaram-o-rumo)).
- **Documento salvo no `localStorage`**, para não ter de importar de novo a cada visita. *Descartado:* guardar no servidor (não havia servidor).

### Como funciona

**Como o documento vira conhecimento.** A leitura é **híbrida**. Blocos com **Pergunta:** e **Resposta:** viram respostas exatas, no mesmo formato do `data.js`. Todo o resto do texto vira **trechos** (parágrafos de até ~600 caracteres, com o título da seção junto).

```text
Pergunta: horário; que horas abre; funcionamento
Resposta: Funcionamos de segunda a sexta, das 6h às 22h.
Sábados, das 8h às 14h.

Aulas coletivas
Oferecemos aulas de spinning, pilates e funcional...
```

Os jeitos de perguntar são separados por `;` e a resposta vai até a próxima linha em branco. No exemplo, "Que horas vocês abrem?" recebe a resposta exata, e "tem pilates?" recebe o parágrafo de Aulas coletivas.

**Ordem de busca da resposta:**

| # | Onde procura | Como |
|---|---|---|
| 1 | Perguntas do documento | Gatilho exato; senão, gatilho cujas palavras importantes aparecem todas na mensagem ("que horas abre" casa com "Que horas vocês abrem?"). |
| 2 | Trechos do documento | Conta as palavras importantes em comum (ignorando "que", "de", "você"...). Exige 2 em comum, ou 1 se a pergunta só tiver uma. Mensagens curtas que o `data.js` conhece ("oi", "ajuda", "que horas são") ficam com o `data.js`. |
| 3 | `data.js` | Como antes: saudação, ajuda, moeda, dado, data, hora... |
| 4 | Resposta padrão | "Desculpa, ainda não entendi isso..." |

**Salvo no navegador.** O hook **useConhecimento** guarda o documento já processado no `localStorage`, com número de versão do formato. Ao reabrir o app, o bot continua sabendo o conteúdo. "Remover documento" apaga e volta ao `data.js`. Se o navegador não tiver espaço, o documento funciona até recarregar e o menu avisa.

![Menu vazio no celular](img/celular-menu-vazio.png)

*Celular: menu antes de importar.*

![Menu com documento no celular](img/celular-menu-documento.png)

*Celular: menu com documento ativo.*

![Respostas vindas de um PDF](img/celular-respostas-pdf.png)

*Celular: respostas vindas de um PDF.*

![Desktop com documento](img/desktop-documento.png)

*Desktop: barra lateral fixa com o documento ativo e respostas do Word importado.*

### Como foi testado
Scripts temporários fora do repositório; todos passaram:

- 27 casos da lógica de importação e busca (blocos Pergunta/Resposta, resposta em várias linhas, títulos, trechos longos, prioridade documento → `data.js`);
- layout em 4 tamanhos de tela (sem rolagem horizontal, input de 16px, botões de 44px);
- 20 verificações do menu (abrir, fechar por botão/Esc/fundo, foco, `inert`, nova conversa, barra no desktop);
- 36 verificações de importação no navegador com arquivos reais .docx, .pdf e .txt (respostas, recarregar a página, trocar e remover documento e os 3 tipos de erro).

Os testes encontraram três bugs, corrigidos antes do commit: o PDF não importava (no pdf.js 6 o `destroy()` fica na tarefa de carregamento), "Que horas vocês abrem?" respondia a hora atual, e quebras de linha dentro de um parágrafo do Word se perdiam.

### Limitações
- A busca por palavras não entende perguntas escritas de outro jeito; é o motivo da mudança para IA.
- PDF escaneado (só imagem) e `.doc` antigo não são lidos.
- Um documento por vez; fica salvo só no navegador onde foi importado.
- Os testes desta feature eram scripts temporários e não estão no repositório.

### Perguntas de entrevista
- **O que é mobile first?** Escrever o CSS base para a tela pequena e usar `min-width` nas media queries para acrescentar o que muda em telas maiores. O celular recebe o CSS mais simples.
- **Por que carregar o pdf.js com `import()` dinâmico?** A biblioteca é grande. Com `import()` ela vira um arquivo separado, baixado só quando alguém importa um PDF, e o app abre mais rápido.

---

## Feature 6: Testes automatizados e documentação (etapa 1)

### Objetivo e problema
- O projeto não tinha nenhum teste no repositório: os testes anteriores eram scripts temporários.
- O README dizia "v0.1", mas a v0.5 já estava pronta.
- A documentação só existia em PDF, difícil de editar.

### O que mudou
- **Vitest** (`package.json`: scripts `test` e `test:watch`; dependência de desenvolvimento `vitest`).
- **`src/bot/gerarResposta.test.js`**: 9 testes do `gerarResposta`.
- **`docs/chatbot-pessoal-features.md`**: todo o conteúdo do PDF, agora como fonte oficial, completado com decisões, limitações e perguntas de entrevista de cada feature.
- **`docs/img/`**: capturas de tela que antes só existiam dentro do PDF.
- **`docs/gerar_pdf.py`** e **`docs/requirements.txt`**: geram o PDF a partir do .md.
- **`README.md`**: status, roadmap do novo plano, decisões técnicas e como rodar os testes.
- **`.gitignore`**: ignora o ambiente Python da documentação (`.venv-docs/`) e arquivos `.env`.

### Decisões
- **Vitest** em vez de Jest: usa a mesma configuração do Vite, entende `import`/`export` sem Babel e tem a mesma API (`describe`, `it`, `expect`). *Descartado:* Jest, que exigiria configurar a transformação de ESM.
- **Base de teste própria** nos testes, em vez do `data.js`: se alguém mudar um texto do `data.js`, os testes de regras não quebram à toa. Só um teste confere o `data.js` de propósito.
- **PDF gerado por Chromium** (Playwright) a partir de HTML. *Descartado:* montar o PDF à mão com reportlab (como antes), que exigia reescrever o layout a cada mudança.

### Como funciona
`npm test` roda `vitest run`, que procura arquivos `*.test.js`, executa cada `it` e mostra quantos passaram. Cada teste chama `gerarResposta` com uma entrada e confere a saída com `expect(...).toBe(...)`.

### Como foi testado
- `npm test`: **9 testes passando** (acentos, maiúsculas, gatilho mais longo, "oito"/"biscoito" não casam com "oi", resposta em função, resposta padrão, base customizada, uso do `data.js`).
- **Prova de que os testes detectam falhas:** troquei de propósito a busca por palavra inteira por um `includes` simples. O teste "só casa palavras inteiras" falhou, como esperado. Depois restaurei o arquivo.
- `npm run lint` e `npm run build`: sem erros.
- PDF gerado a partir deste .md e aberto para conferir páginas, tabelas e imagens.

### Limitações
- Sem testes automatizados de componentes nem de interface no repositório.
- Os testes de `gerarResposta` devem sair na etapa 3, junto com as respostas fixas.

### Perguntas de entrevista
- **Como você sabe que um teste testa algo?** Quebro de propósito o código que ele deveria proteger e confiro se ele falha. Se continuar passando, o teste não vale nada.
- **Por que Vitest num projeto Vite?** Ele reaproveita a configuração do Vite, então os testes entendem o código do mesmo jeito que o app, sem configuração extra.

---

## Feature 7: Back-end com IA (etapa 2)

### Objetivo e problema
Responder perguntas escritas de qualquer jeito, com base no documento do negócio, sem a chave da IA aparecer no navegador. Resolve o caso "Que horas vocês abrem?", que a busca por palavras respondia com a hora atual.

### O que mudou
Commits `e3d81b2` (back-end) e `c2cbb93` (testes). Tudo dentro de `backend/` (veja a [estrutura](#estrutura-do-codigo)), mais `.gitignore` (caches do Python).

- **`POST /chat`** recebe `{ pergunta, documento?, historico? }` e devolve `{ resposta }`. Sem `documento`, usa o texto da barbearia fictícia (`app/documentos/barbearia.txt`): horários, preços, endereço, pagamento e agendamento.
- **`GET /saude`** responde `{ "status": "ok" }`, para a hospedagem saber se o servidor está no ar.
- Documentação interativa automática do FastAPI em `/docs`.

### Decisões

**Provedor de IA: Gemini (`gemini-3.8-flash`).** Comparação feita em 23/12/2026 nas páginas oficiais:

| Provedor | Plano gratuito | Preço pago (por 1 milhão de tokens, entrada / saída) | Por que não / por que sim |
|---|---|---|---|
| **Gemini** (escolhido) | Sim, sem cartão | US$ 0,75 / 3,75 (dobra em 01/01/2027) | Custo zero para um portfólio. No plano grátis, o Google pode usar o conteúdo para melhorar produtos: aceitável com uma barbearia fictícia. |
| Groq | Sim, com 100 pedidos por dia | Não informado na página oficial | Limite diário baixo para uma demonstração pública. |
| Anthropic | Não (compra mínima de US$ 5) | Haiku 5.5: US$ 0,10 / 0,50 | Ótimo para seguir o documento, mas exige cartão desde o início. Fica como plano B. |
| OpenAI | Não confirmado | Não encontrado na página oficial | Sem plano gratuito claro. |

Outras decisões:

- **Toda a parte do Gemini fica em `ia.py`.** Trocar de provedor é reescrever um arquivo com a mesma função `responder(instrucoes, conversa)`.
- **O documento vai inteiro para o modelo**, sem RAG: textos de pequenos negócios são curtos. O limite é de 50 mil caracteres (~12 mil tokens).
- **Proteção contra "injeção de prompt":** as regras vêm antes do documento, e o documento fica entre `<documento>` e `</documento>`, com a regra de tratá-lo só como dado. Isso reduz o risco, mas nenhum modelo garante 100%.
- **Frase fixa para o que não está no documento** ("Não encontrei essa informação no documento."), para o front-end e os testes reconhecerem o caso.
- **`generate_content` da biblioteca `google-genai`** em vez da nova API "Interactions", que a documentação passou a recomendar: `generate_content` continua suportado, é o que mais aparece em exemplos e é mais simples de explicar.
- **Sem `temperature`:** a documentação diz que o Gemini 3.8 Flash ignora esse ajuste. Usamos `thinking_level="low"` (menos "raciocínio", resposta mais rápida) e no máximo 1024 tokens de saída.
- **Limite por IP feito à mão** (`limite.py`, ~30 linhas) em vez de uma biblioteca como a `slowapi`: é pouco código e dá para explicar linha por linha. Padrão de 10 perguntas por minuto.
- **Rotas com `def` (síncronas):** o FastAPI as executa em threads separadas, então uma pergunta lenta não trava as outras. Fica mais simples que `async` com a biblioteca do Gemini.
- **Bibliotecas novas** (todas com versão fixa): `fastapi` e `uvicorn` (API e servidor), `google-genai` (biblioteca oficial do Gemini), `python-dotenv` (lê o `backend/.env`); para desenvolvimento, `pytest`, `httpx` (exigido pelo `TestClient`) e `ruff` (lint).

### Como funciona
1. O front-end (na etapa 3) envia a pergunta, o texto do negócio e as últimas mensagens.
2. O **Pydantic** confere o formato: pergunta de 1 a 500 caracteres (espaços nas pontas são removidos), documento até 50 mil, no máximo 10 mensagens de histórico com até 1000 caracteres cada, e papel `usuario` ou `bot`. Fora disso, a resposta é **422** e a IA nem é chamada.
3. O **limite por IP** guarda o horário das perguntas de cada IP no último minuto. Acima do limite, a resposta é **429**, com o cabeçalho `Retry-After`.
4. `prompt.py` monta as **instruções** (regras + documento) e a **conversa** (histórico + pergunta, com os papéis que o Gemini usa: `user` e `model`).
5. `ia.py` chama o Gemini e devolve o texto. Os erros viram mensagens claras: sem chave → **503**; limite do Gemini → **503** ("tente em um minuto"); outras falhas e tempo esgotado (30 s) → **502**.
6. O **CORS** só libera os endereços do front-end configurados em `ORIGENS_PERMITIDAS`.

A chave fica só em `backend/.env` (ignorado pelo git); o `backend/.env.example` mostra os nomes das variáveis, sem valores.

### Como foi testado
- **pytest: 20 testes passando**, com a IA simulada:
  - rota: barbearia como padrão, documento enviado, histórico na ordem, resposta "não encontrei" repassada, 6 tipos de pedido inválido (422, sem chamar a IA), erro da IA vira mensagem, limite por IP (429), CORS só para as origens configuradas;
  - prompt: regras antes do documento, marcadores, conversão de papéis;
  - limite: relógio controlado pelo teste;
  - `ia.py`: cliente do Gemini falso (sem chave, erro 429, outros erros, resposta vazia).
- **ruff:** sem problemas (`ruff check` e `ruff format`).
- **Servidor real (uvicorn) chamado por HTTP:** sem chave → 503 "A IA não está configurada no servidor."; pergunta só com espaços → 422; chave inválida → o Google recusou e a API devolveu 502 com mensagem clara.
- **Ainda não testado com a IA de verdade:** precisa de uma chave válida em `backend/.env`. Até lá, os dois critérios da etapa ("Que horas vocês abrem?" respondida corretamente e "não encontrei essa informação" para pergunta fora do documento) só foram conferidos com a IA simulada.

### Limitações
- O limite por IP fica na memória: zera quando o servidor reinicia e não é dividido entre várias cópias do servidor. Atrás do proxy da hospedagem, o IP visto pode ser o do proxy (será tratado na etapa 6).
- No plano grátis do Gemini, o Google pode usar o que é enviado para melhorar seus produtos: não envie dados sensíveis.
- O modelo pode errar, mesmo com as regras. As regras reduzem invenções e injeções de prompt, mas não as eliminam.
- O front-end ainda não usa este back-end (etapa 3).

### Perguntas de entrevista
- **Por que não chamar o Gemini direto do React?** Tudo que vai para o navegador é público: qualquer visitante veria a chave e poderia gastar a cota. O back-end guarda a chave e ainda valida e limita os pedidos.
- **Como você testa código que chama uma IA sem gastar nada?** A rota recebe a função da IA por injeção de dependência (`Depends(obter_ia)`). Nos testes, troco por uma IA falsa que devolve uma resposta pronta e registra o que recebeu. Assim confiro o que é enviado e como cada erro é tratado.

---

## Próxima etapa: conectar o React ao back-end (etapa 3)

- Um módulo só para as chamadas à API, com o endereço do back-end numa variável de ambiente do Vite.
- `useChat` assíncrono: carregando, erro, tempo limite, cancelar e "tentar de novo".
- Remover o atraso artificial de 900 ms e as respostas fixas (`data.js`, busca por palavras) com os testes que deixarem de fazer sentido.
- Testar sucesso e falhas.

**Pronto quando:** o chat responde pela IA e, com o back-end desligado, mostra um erro claro sem perder a mensagem.

## Como gerar este PDF

```bash
python -m venv .venv-docs
.venv-docs/Scripts/pip install -r docs/requirements.txt   # Windows
.venv-docs/Scripts/python docs/gerar_pdf.py
```

No Linux/macOS, troque `Scripts` por `bin`. Na primeira vez, se o Chromium do Playwright não estiver instalado, rode também `.venv-docs/Scripts/playwright install chromium`.
