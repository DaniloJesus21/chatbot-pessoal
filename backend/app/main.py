"""API do Chatbot Pessoal.

Rodar em desenvolvimento (dentro de backend/):
    .venv/Scripts/python -m uvicorn app.main:app --reload
Documentação interativa: http://localhost:8000/docs
"""

from collections.abc import Callable
from pathlib import Path
from typing import Annotated

from fastapi import Depends, FastAPI, HTTPException, Query, Request
from fastapi.middleware.cors import CORSMiddleware
from starlette.concurrency import run_in_threadpool

from app import config, ia
from app.esquemas import DocumentoExtraido, PedidoChat, RespostaChat
from app.extracao import ErroDocumento, extrair_texto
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


def ip_do_visitante(request: Request) -> str:
    """IP de quem fez o pedido, usado no limite por minuto.

    Na Vercel, request.client é o proxy dela, e o IP real vem em x-forwarded-for.
    A Vercel reescreve esse cabeçalho, então o visitante não consegue falsificá-lo.
    Fora de um proxy confiável o cabeçalho é ignorado: qualquer um poderia enviá-lo
    com um IP diferente a cada pedido e escapar do limite.
    """
    if config.CONFIAR_PROXY:
        primeiro = request.headers.get("x-forwarded-for", "").split(",")[0].strip()
        if primeiro:
            return primeiro
    return request.client.host if request.client else "desconhecido"


def limitar_por_ip(request: Request) -> None:
    espera = limite.permitir(ip_do_visitante(request))
    if espera:
        raise HTTPException(
            status_code=429,
            detail="Você fez muitos pedidos seguidos. Espere um pouco e tente de novo.",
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


async def ler_corpo_com_limite(request: Request) -> bytes:
    """Lê o arquivo enviado em pedaços, parando assim que passar do limite.

    Assim um arquivo enorme não chega a ser carregado inteiro na memória.
    """
    conteudo = bytearray()
    async for pedaco in request.stream():
        conteudo += pedaco
        if len(conteudo) > config.MAX_ARQUIVO_BYTES:
            limite_mb = config.MAX_ARQUIVO_BYTES // (1024 * 1024)
            raise HTTPException(status_code=413, detail=f"O arquivo passa de {limite_mb} MB.")
    return bytes(conteudo)


@app.post(
    "/documentos",
    response_model=DocumentoExtraido,
    dependencies=[Depends(limitar_por_ip)],
    openapi_extra={
        "requestBody": {
            "required": True,
            "content": {
                "application/octet-stream": {"schema": {"type": "string", "format": "binary"}}
            },
        }
    },
)
async def documentos(
    request: Request,
    nome: Annotated[str, Query(min_length=1, max_length=200, description="Nome do arquivo")],
) -> DocumentoExtraido:
    """Recebe um PDF, Word (.docx) ou .txt no corpo do pedido e devolve o texto.

    O arquivo vai direto no corpo (não em multipart) e fica só na memória:
    nada é salvo no servidor.
    """
    conteudo = await ler_corpo_com_limite(request)
    try:
        # Ler PDF pesa na CPU: roda numa thread para não travar outros pedidos
        texto = await run_in_threadpool(extrair_texto, conteudo, nome)
    except ErroDocumento as erro:
        raise HTTPException(status_code=erro.status, detail=erro.mensagem) from erro
    return DocumentoExtraido(nome=nome, texto=texto, caracteres=len(texto))
