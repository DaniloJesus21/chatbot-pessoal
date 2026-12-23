"""Preparação comum dos testes: a IA de verdade nunca é chamada aqui."""

import pytest
from fastapi.testclient import TestClient

from app.main import app, limite, obter_ia


class IAFalsa:
    """Finge ser a IA: guarda o que recebeu e devolve uma resposta pronta."""

    def __init__(self, resposta="Resposta simulada.", erro=None):
        self.resposta = resposta
        self.erro = erro
        self.chamadas = []

    def __call__(self, instrucoes, conversa):
        self.chamadas.append({"instrucoes": instrucoes, "conversa": conversa})
        if self.erro:
            raise self.erro
        return self.resposta


@pytest.fixture
def ia_falsa():
    falsa = IAFalsa()
    app.dependency_overrides[obter_ia] = lambda: falsa
    yield falsa
    app.dependency_overrides.clear()


@pytest.fixture
def cliente(ia_falsa):
    limite.pedidos.clear()  # cada teste começa sem perguntas registradas
    return TestClient(app)
