"""Configurações lidas das variáveis de ambiente.

Em desenvolvimento, elas vêm do arquivo backend/.env (ignorado pelo git).
Em produção, a hospedagem define as variáveis direto, sem arquivo.
"""

import os
from pathlib import Path

from dotenv import load_dotenv

load_dotenv(Path(__file__).resolve().parent.parent / ".env")


def _lista(valor: str) -> list[str]:
    return [item.strip() for item in valor.split(",") if item.strip()]


GEMINI_API_KEY = os.getenv("GEMINI_API_KEY", "")
GEMINI_MODELO = os.getenv("GEMINI_MODELO", "gemini-3.5-flash-lite")
ORIGENS_PERMITIDAS = _lista(
    os.getenv("ORIGENS_PERMITIDAS", "http://localhost:5173,http://localhost:4173")
)
LIMITE_POR_MINUTO = int(os.getenv("LIMITE_POR_MINUTO", "10"))

# Atrás de um proxy confiável, o IP do visitante vem no cabeçalho x-forwarded-for.
# A Vercel define VERCEL=1 sozinha, então lá isso liga sem configuração.
CONFIAR_PROXY = os.getenv("CONFIAR_PROXY", "1" if os.getenv("VERCEL") else "0") == "1"

# Limites de tamanho do pedido (em caracteres)
MAX_PERGUNTA = 500
MAX_DOCUMENTO = 50_000  # cerca de 12 mil tokens: sobra espaço e o custo fica baixo
MAX_MENSAGEM_HISTORICO = 1_000
MAX_HISTORICO = 10  # só as últimas mensagens dão contexto suficiente

# Limites do arquivo enviado em POST /documentos
# 4 MB: a Vercel recusa pedidos acima de 4,5 MB antes de chegarem ao código
MAX_ARQUIVO_BYTES = 4 * 1024 * 1024
MAX_PAGINAS_PDF = 100

TEMPO_LIMITE_IA_MS = 30_000
