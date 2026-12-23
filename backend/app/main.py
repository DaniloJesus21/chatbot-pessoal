"""API do Chatbot Pessoal.

Rodar em desenvolvimento (dentro de backend/):
    .venv/Scripts/python -m uvicorn app.main:app --reload
Documentação interativa: http://localhost:8000/docs
"""

from collections.abc import Callable
from pathlib import Path
from typing import Annotated

from fastapi import Depends, FastAPI, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware

from app import config, ia
from app.esquemas import PedidoChat, RespostaChat
from app.limite import LimitePorIP
from app.prompt import montar_conversa, montar_instrucoes

DOCUMENTO_EXEMPLO = (Path(__file__).parent / "documentos" / "barbearia.txt").read_text(
    encoding="utf-8"
)

app = FastAPI(title="Chatbot Pessoal API")

# CORS: o navegador só deixa o front-end chamar a API se a origem estiver liberada
app.add_middleware(
    CORSMiddleware,
    allow_origins=config.ORIGENS_PERMITIDAS,
    allow_methods=["GET", "POST"],
    allow_headers=["Content-Type"],
)

limite = LimitePorIP(maximo=config.LIMITE_POR_MINUTO)


def limitar_por_ip(request: Request) -> None:
    # Atrás de um proxy (na hospedagem), este IP pode ser o do proxy; ver a etapa 6
    ip = request.client.host if request.client else "desconhecido"
    espera = limite.permitir(ip)
    if espera:
        raise HTTPException(
            status_code=429,
            detail="Você fez muitas perguntas seguidas. Espere um pouco e tente de novo.",
            headers={"Retry-After": str(int(espera) + 1)},
        )


# Tipo da função que fala com a IA: (instrucoes, conversa) -> texto
Responder = Callable[[str, list[dict]], str]


def obter_ia() -> Responder:
    """Entrega a função que fala com a IA. Nos testes, é trocada por uma falsa."""
    return ia.responder


@app.get("/saude")
def saude() -> dict:
    """Mostra que o servidor está no ar (útil para a hospedagem)."""
    return {"status": "ok"}


@app.post("/chat", response_model=RespostaChat, dependencies=[Depends(limitar_por_ip)])
def chat(pedido: PedidoChat, responder: Annotated[Responder, Depends(obter_ia)]) -> RespostaChat:
    documento = pedido.documento or DOCUMENTO_EXEMPLO
    instrucoes = montar_instrucoes(documento)
    conversa = montar_conversa(pedido.historico, pedido.pergunta)
    try:
        texto = responder(instrucoes, conversa)
    except ia.ErroIA as erro:
        raise HTTPException(status_code=erro.status, detail=erro.mensagem) from erro
    return RespostaChat(resposta=texto)
