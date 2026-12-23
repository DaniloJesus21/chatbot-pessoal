# Chatbot Pessoal

Chatbot em React, pensado primeiro para o celular, que responde as perguntas dos clientes de um pequeno negócio com base num documento da empresa (PDF ou Word).

## Motivação

Pequenos negócios, como barbearias, restaurantes e clínicas, respondem as mesmas perguntas o dia inteiro: horário de funcionamento, preços, endereço, como agendar. Muitos sites dessas empresas não têm nenhum atendimento automático, e quando têm, é um robô de menu que não entende o que o cliente escreve.

O Chatbot Pessoal resolve isso: o dono envia um documento com as informações da empresa, e o bot responde os clientes em linguagem natural, a qualquer hora.

## Status

🚧 Em desenvolvimento. Versão atual: **v0.9**.

O que já funciona:

- **respostas com IA** (Gemini) com base no documento do negócio; sem documento, o exemplo é uma barbearia fictícia;
- demonstração pronta: o exemplo vem marcado, o cabeçalho mostra o documento em uso e há perguntas sugeridas clicáveis, incluindo uma que o documento não responde;
- carregando, erro claro com "Tentar de novo", tempo limite e botão "Cancelar"; a pergunta nunca se perde;
- layout mobile first com menu lateral (gaveta no celular, barra fixa no desktop);
- envio de PDF, Word (.docx) e .txt: o back-end confere o tipo real e extrai o texto em memória, sem guardar o arquivo; o texto fica salvo no navegador;
- back-end FastAPI (`backend/`) com validação, limite por IP e CORS;
- acessibilidade revisada: contraste dentro da WCAG, foco visível e uso completo pelo teclado;
- testes automatizados no front (Vitest) e no back-end (pytest).

**Limitações atuais:** PDF escaneado (só imagem) e `.doc` antigo não são lidos; o documento vai inteiro a cada pergunta, até 50 mil caracteres.

## Tecnologias

- React 19 + Vite
- CSS puro (mobile first)
- Vitest (testes)
- Back-end: Python 3.12, FastAPI, Pydantic, pytest, `pypdf` e `python-docx`
- IA: Google Gemini (`gemini-3.5-flash-lite`, plano gratuito), pela biblioteca `google-genai`

## Decisões técnicas

- **Lógica fora da tela.** Os componentes só desenham. O estado da conversa fica no hook `useChat`, as regras de como ele muda ficam num reducer puro (`src/bot/conversa.js`) e a chamada ao back-end fica isolada em `src/api/chat.js`.
- **Mobile first.** O CSS base é o do celular; tablet (768px) e desktop (1024px) só acrescentam o que muda.
- **Do "gatilho → resposta" para a IA.** Transformar o documento em gatilhos e respostas não entende perguntas escritas de outro jeito. O texto do documento é enviado, junto com a pergunta e as últimas mensagens, a um modelo de IA, instruído a responder só com base nele.
- **IA chamada por um back-end próprio.** Se o navegador chamasse a IA direto, a chave da API ficaria exposta a qualquer visitante.
- **Gemini, isolado num arquivo.** Escolhido por ter plano gratuito sem cartão (comparado com Groq, OpenAI e Anthropic). Todo o código do Gemini fica em `backend/app/ia.py`, então trocar de provedor é mudar um arquivo.
- **Falhas de rede tratadas na tela.** Cada falha (servidor fora do ar, demora, cancelamento, erro da IA) vira uma mensagem clara com "Tentar de novo", que reenvia a mesma pergunta.
- **Arquivo validado pelo conteúdo, nunca salvo.** O back-end confere os primeiros bytes (um programa renomeado para `.pdf` é recusado), lê o envio em pedaços até 5 MB e extrai o texto em memória.
- **O documento é dado, não ordem.** As regras vêm antes do documento, que fica entre marcadores, e o modelo é instruído a responder "Não encontrei essa informação no documento." em vez de inventar.
- **Sem RAG por enquanto.** Documentos de pequenos negócios são curtos e cabem inteiros na pergunta ao modelo; embeddings e banco vetorial seriam complexidade sem ganho agora.

Os detalhes de cada feature (o que mudou, por quê, como foi testado e as limitações) estão em [docs/chatbot-pessoal-features.md](docs/chatbot-pessoal-features.md).

## Roadmap

### Fase 1: Front-end em React

- [x] **v0.1 · Interface.** Lista de mensagens, campo de texto e botão de enviar.
- [x] **v0.2 · Estado e respostas fixas.** A mensagem entra na lista e o bot responde com base no `data.js`.
- [x] **v0.3 · Experiência de uso.** Enter, limpar o campo, rolagem automática e "digitando...".
- [x] **v0.4 · Organização.** Componentes reutilizáveis, hook `useChat` e lógica do bot isolada.
- [x] **v0.5 · Mobile first, menu e importação.** Layout para celular, menu lateral e leitura de PDF/Word por palavras-chave.

### Fase 2: IA com base no documento

- [x] **Etapa 1 · Testes e documentação.** Vitest, documentação em Markdown e README atualizado.
- [x] **v0.6 · Back-end com IA.** FastAPI com `POST /chat`, respondendo só com base no texto de uma barbearia fictícia.
- [x] **v0.7 · React conectado ao back-end.** Carregamento, erro, tempo limite e "tentar de novo"; saem as respostas fixas.
- [x] **v0.8 · Upload de PDF e Word.** O back-end extrai o texto, e o React o envia junto com cada pergunta.
- [x] **v0.9 · Demonstração.** Barbearia de exemplo e perguntas sugeridas clicáveis.

### Fase 3: Publicação

- [ ] **v1.0 · Publicação.** GitHub Actions, hospedagem gratuita e link no ar.

## Próximos passos (fora do escopo atual)

Ficam para depois da v1.0: login, banco de dados, memória do usuário, um chatbot por cliente e RAG (embeddings e banco vetorial).

## Como rodar

Requer Node.js 22.12 ou mais recente (exigência do Vitest; o Vite aceita a partir do 20.19).

```bash
npm install
npm run dev       # abre o app em modo de desenvolvimento
npm test          # roda os testes uma vez
npm run lint      # confere o estilo do código
npm run build     # gera a versão de produção em dist/
```

O chat precisa do back-end rodando (seção abaixo). Se ele não estiver em `http://localhost:8000`, copie `.env.example` para `.env` na raiz e ajuste `VITE_API_URL`.

### Back-end (API com IA)

Requer Python 3.12 e uma chave gratuita do Gemini, criada em [aistudio.google.com/apikey](https://aistudio.google.com/apikey).

```bash
cd backend
python -m venv .venv
.venv/Scripts/pip install -r requirements-dev.txt   # no Linux/macOS: .venv/bin/pip
cp .env.example .env                                # depois, coloque a chave em backend/.env
.venv/Scripts/python -m uvicorn app.main:app --reload
```

A API fica em `http://localhost:8000`, e a documentação interativa (para testar perguntas pelo navegador) em `http://localhost:8000/docs`. Exemplo de pedido para `POST /chat`:

```json
{ "pergunta": "Que horas vocês abrem?" }
```

Sem o campo `documento`, a API usa o texto da barbearia fictícia de exemplo.

`POST /documentos?nome=arquivo.pdf` recebe o arquivo no corpo do pedido e devolve o texto:

```bash
curl -X POST "http://localhost:8000/documentos?nome=menu.pdf" --data-binary @menu.pdf
```

A chave fica **só** em `backend/.env`, que o git ignora.

Testes e lint do back-end (dentro de `backend/`):

```bash
.venv/Scripts/python -m pytest
.venv/Scripts/python -m ruff check .
```

### Documentação em PDF (opcional)

O PDF é uma cópia do `.md` gerada com Python:

```bash
python -m venv .venv-docs
.venv-docs/Scripts/pip install -r docs/requirements.txt   # no Linux/macOS: .venv-docs/bin/pip
.venv-docs/Scripts/python docs/gerar_pdf.py
```

## Autor

Danilo, estudante de Engenharia de Software.
