"""Testes do ia.py com um cliente do Gemini falso (nenhuma chamada real)."""

import pytest
from google.genai import errors

from app import config, ia


class RespostaFalsa:
    def __init__(self, text):
        self.text = text


class ClienteFalso:
    """Imita cliente.models.generate_content(...)."""

    def __init__(self, texto=None, erro=None):
        self.models = self
        self.texto = texto
        self.erro = erro
        self.argumentos = None

    def generate_content(self, **argumentos):
        self.argumentos = argumentos
        if self.erro:
            raise self.erro
        return RespostaFalsa(self.texto)


@pytest.fixture
def com_chave(monkeypatch):
    monkeypatch.setattr(config, "GEMINI_API_KEY", "chave-de-teste")


def usar_cliente(monkeypatch, cliente):
    monkeypatch.setattr(ia, "_cliente", cliente)


def test_devolve_o_texto_sem_espacos_nas_pontas(monkeypatch, com_chave):
    falso = ClienteFalso(texto="  Abrimos às 9h.\n")
    usar_cliente(monkeypatch, falso)

    assert ia.responder("regras", [{"role": "user", "parts": [{"text": "oi"}]}]) == (
        "Abrimos às 9h."
    )
    assert falso.argumentos["model"] == config.GEMINI_MODELO
    assert falso.argumentos["config"].system_instruction == "regras"


def test_sem_chave_avisa_que_a_ia_nao_esta_configurada(monkeypatch):
    monkeypatch.setattr(config, "GEMINI_API_KEY", "")

    with pytest.raises(ia.ErroIA) as erro:
        ia.responder("regras", [])
    assert erro.value.status == 503


def test_limite_do_gemini_vira_erro_503(monkeypatch, com_chave):
    limite_excedido = errors.APIError(429, {"error": {"message": "quota"}})
    usar_cliente(monkeypatch, ClienteFalso(erro=limite_excedido))

    with pytest.raises(ia.ErroIA) as erro:
        ia.responder("regras", [])
    assert erro.value.status == 503
    assert "um minuto" in erro.value.mensagem


def test_modelo_sobrecarregado_vira_erro_503(monkeypatch, com_chave):
    sobrecarga = errors.ServerError(503, {"error": {"message": "high demand"}})
    usar_cliente(monkeypatch, ClienteFalso(erro=sobrecarga))

    with pytest.raises(ia.ErroIA) as erro:
        ia.responder("regras", [])
    assert erro.value.status == 503
    assert "sobrecarregada" in erro.value.mensagem


def test_outros_erros_viram_502(monkeypatch, com_chave):
    usar_cliente(monkeypatch, ClienteFalso(erro=TimeoutError()))

    with pytest.raises(ia.ErroIA) as erro:
        ia.responder("regras", [])
    assert erro.value.status == 502


def test_resposta_vazia_vira_erro(monkeypatch, com_chave):
    usar_cliente(monkeypatch, ClienteFalso(texto=None))

    with pytest.raises(ia.ErroIA):
        ia.responder("regras", [])
