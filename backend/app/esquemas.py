"""Formato dos dados que entram e saem da API, validados pelo Pydantic.

Se o pedido vier fora do formato (campo faltando, texto grande demais...),
o FastAPI responde 422 sozinho, antes de chegar à IA.
"""

from typing import Literal

from pydantic import BaseModel, ConfigDict, Field

from app import config


class Mensagem(BaseModel):
    """Uma mensagem anterior da conversa."""

    model_config = ConfigDict(str_strip_whitespace=True)

    papel: Literal["usuario", "bot"]
    texto: str = Field(min_length=1, max_length=config.MAX_MENSAGEM_HISTORICO)


class PedidoChat(BaseModel):
    """O que o front-end envia para POST /chat."""

    # Tira espaços das pontas: uma pergunta só com espaços vira "" e é recusada
    model_config = ConfigDict(str_strip_whitespace=True)

    pergunta: str = Field(min_length=1, max_length=config.MAX_PERGUNTA)
    # Texto do negócio. Se não vier, usamos o da barbearia de exemplo.
    documento: str | None = Field(default=None, max_length=config.MAX_DOCUMENTO)
    historico: list[Mensagem] = Field(default_factory=list, max_length=config.MAX_HISTORICO)


class RespostaChat(BaseModel):
    """O que a API devolve."""

    resposta: str


class DocumentoExtraido(BaseModel):
    """O que POST /documentos devolve: o texto que vai junto com cada pergunta."""

    nome: str
    texto: str
    caracteres: int
