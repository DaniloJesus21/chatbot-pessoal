# Etapa 2: back-end com IA e texto fixo

## 1. O que foi feito

- Comparei Gemini, Groq, OpenAI e Anthropic nas páginas oficiais, e você escolheu o **Gemini** (`gemini-3.8-flash`, plano gratuito).
- Criei `backend/` com FastAPI: `POST /chat` (pergunta + documento + histórico) e `GET /saude`. Sem documento, a API usa o texto de uma barbearia fictícia.
- O modelo recebe regras para responder só com o documento, dizer "Não encontrei essa informação no documento.", nunca inventar preços ou horários e tratar o documento como dado.
- Validação com Pydantic, limites de tamanho, limite de 10 perguntas por minuto por IP, CORS, chave só em `backend/.env` e `.env.example` com os nomes das variáveis.
- 20 testes com pytest (IA simulada) e lint com ruff; documentação e README atualizados.

## 2. Commits

```text
4c3542a docs: documenta o back-end com IA (feature 7)
c2cbb93 test: testa o back-end com a IA simulada
e3d81b2 feat: cria back-end FastAPI que responde com o Gemini
```

(Mais o commit deste relatório.) Nenhum push foi feito.

## 3. Resultados

| Verificação | Resultado |
|---|---|
| `pytest` (back-end) | 20 de 20 passando. |
| `ruff check` e `ruff format` | Sem problemas. O ruff apontou `Depends()` como valor padrão; troquei pela forma com `Annotated`, recomendada pelo FastAPI. |
| Servidor real (uvicorn) por HTTP | Sem chave → 503 "A IA não está configurada no servidor."; pergunta só com espaços → 422; chave inválida → o Google recusou e a API devolveu 502 com mensagem clara. |
| Front-end (`npm run lint`, `npm test`) | Sem erros; 9 de 9 testes. O build não foi rodado: nenhum arquivo do front mudou. |
| PDF | 22 páginas, conferidas como imagem. |
| **IA de verdade** | **Não testada.** Falta uma chave válida em `backend/.env`. Os dois critérios de "pronto" ("Que horas vocês abrem?" e "não encontrei essa informação") só foram conferidos com a IA simulada. |

## 4. Como testar manualmente

1. Crie uma chave gratuita em <https://aistudio.google.com/apikey>.
2. Copie `backend/.env.example` para `backend/.env` e coloque a chave depois de `GEMINI_API_KEY=`. Não cole a chave no chat.
3. Dentro de `backend/`: `python -m venv .venv`, depois `.venv/Scripts/pip install -r requirements-dev.txt` e `.venv/Scripts/python -m uvicorn app.main:app --reload`.
4. Abra <http://localhost:8000/docs>, clique em `POST /chat` → "Try it out" e envie:
   - `{ "pergunta": "Que horas vocês abrem?" }`: deve citar terça a sexta das 9h às 20h, sábado das 8h às 18h e domingo das 9h às 13h;
   - `{ "pergunta": "Vocês fazem luzes no cabelo?" }`: deve responder "Não encontrei essa informação no documento.";
   - `{ "pergunta": "   " }`: deve dar erro 422.
5. Envie mais de 10 perguntas em um minuto: a 11ª recebe 429.

## 5. O que estudar no código

- `backend/app/prompt.py`: as regras do modelo e por que o documento vem depois delas, entre marcadores.
- `backend/app/main.py`: `Depends(obter_ia)` (injeção de dependência) e como `tests/conftest.py` troca a IA por uma falsa.
- `backend/app/esquemas.py`: validação com Pydantic e o erro 422 automático.
- `backend/app/limite.py`: janela deslizante com `deque`, e por que existe o `Lock`.
- `backend/app/ia.py`: como os erros do Gemini viram mensagens com status 502 e 503, e por que só este arquivo conhece o provedor.

## 6. Pendência

Quando a chave estiver em `backend/.env`, me avise: eu rodo as duas perguntas contra o Gemini de verdade, registro o resultado na documentação e fecho a etapa.

**Pronto para você revisar e dar o push.**
