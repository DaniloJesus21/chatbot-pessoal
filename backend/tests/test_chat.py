"""Testes da rota POST /chat, com a IA simulada."""

from app import config
from app.ia import ErroIA
from app.prompt import RESPOSTA_NAO_ENCONTRADA


def test_saude(cliente):
    assert cliente.get("/saude").json() == {"status": "ok"}


def test_pergunta_usa_a_barbearia_quando_nao_vem_documento(cliente, ia_falsa):
    ia_falsa.resposta = "Abrimos de terça a sexta às 9h."

    resposta = cliente.post("/chat", json={"pergunta": "Que horas vocês abrem?"})

    assert resposta.status_code == 200
    assert resposta.json() == {"resposta": "Abrimos de terça a sexta às 9h."}
    enviado = ia_falsa.chamadas[0]
    assert "Terça a sexta: das 9h às 20h." in enviado["instrucoes"]
    assert enviado["conversa"][-1] == {
        "role": "user",
        "parts": [{"text": "Que horas vocês abrem?"}],
    }


def test_resposta_nao_encontrada_chega_ao_usuario(cliente, ia_falsa):
    ia_falsa.resposta = RESPOSTA_NAO_ENCONTRADA

    resposta = cliente.post("/chat", json={"pergunta": "Vocês fazem luzes?"})

    assert resposta.json()["resposta"] == "Não encontrei essa informação no documento."


def test_usa_o_documento_enviado(cliente, ia_falsa):
    cliente.post(
        "/chat",
        json={"pergunta": "Qual o horário?", "documento": "Academia X. Abre às 6h."},
    )

    instrucoes = ia_falsa.chamadas[0]["instrucoes"]
    assert "Academia X. Abre às 6h." in instrucoes
    assert "Barbearia Bigode Fino" not in instrucoes


def test_envia_o_historico_na_ordem(cliente, ia_falsa):
    cliente.post(
        "/chat",
        json={
            "pergunta": "E no sábado?",
            "historico": [
                {"papel": "usuario", "texto": "Que horas abre na terça?"},
                {"papel": "bot", "texto": "Às 9h."},
            ],
        },
    )

    papeis = [item["role"] for item in ia_falsa.chamadas[0]["conversa"]]
    assert papeis == ["user", "model", "user"]


def test_recusa_pedidos_invalidos_sem_chamar_a_ia(cliente, ia_falsa):
    invalidos = [
        {},  # sem pergunta
        {"pergunta": "   "},  # só espaços
        {"pergunta": "a" * (config.MAX_PERGUNTA + 1)},
        {"pergunta": "oi", "documento": "a" * (config.MAX_DOCUMENTO + 1)},
        {"pergunta": "oi", "historico": [{"papel": "usuario", "texto": "x"}] * 11},
        {"pergunta": "oi", "historico": [{"papel": "sistema", "texto": "x"}]},
    ]
    for corpo in invalidos:
        assert cliente.post("/chat", json=corpo).status_code == 422, corpo
    assert ia_falsa.chamadas == []


def test_erro_da_ia_vira_mensagem_clara(cliente, ia_falsa):
    ia_falsa.erro = ErroIA("O serviço de IA falhou. Tente de novo em instantes.")

    resposta = cliente.post("/chat", json={"pergunta": "Aceita Pix?"})

    assert resposta.status_code == 502
    assert resposta.json() == {"detail": "O serviço de IA falhou. Tente de novo em instantes."}


def test_limita_perguntas_por_ip(cliente):
    for _ in range(config.LIMITE_POR_MINUTO):
        assert cliente.post("/chat", json={"pergunta": "oi"}).status_code == 200

    resposta = cliente.post("/chat", json={"pergunta": "oi"})

    assert resposta.status_code == 429
    assert int(resposta.headers["Retry-After"]) > 0


def esgotar_limite(cliente, ip):
    for _ in range(config.LIMITE_POR_MINUTO):
        cliente.post("/chat", json={"pergunta": "oi"}, headers={"X-Forwarded-For": ip})


def test_atras_do_proxy_cada_visitante_tem_seu_limite(cliente, monkeypatch):
    monkeypatch.setattr(config, "CONFIAR_PROXY", True)
    esgotar_limite(cliente, "203.0.113.1")

    bloqueado = cliente.post(
        "/chat", json={"pergunta": "oi"}, headers={"X-Forwarded-For": "203.0.113.1"}
    )
    outro = cliente.post(
        "/chat", json={"pergunta": "oi"}, headers={"X-Forwarded-For": "203.0.113.2, 10.0.0.1"}
    )

    assert bloqueado.status_code == 429
    assert outro.status_code == 200


def test_sem_proxy_o_cabecalho_de_ip_e_ignorado(cliente, monkeypatch):
    monkeypatch.setattr(config, "CONFIAR_PROXY", False)
    esgotar_limite(cliente, "203.0.113.1")

    # trocar o cabeçalho não escapa do limite: o IP usado é o da conexão
    resposta = cliente.post(
        "/chat", json={"pergunta": "oi"}, headers={"X-Forwarded-For": "203.0.113.9"}
    )

    assert resposta.status_code == 429


def test_cors_libera_so_as_origens_configuradas(cliente):
    def preflight(origem):
        return cliente.options(
            "/chat",
            headers={"Origin": origem, "Access-Control-Request-Method": "POST"},
        )

    liberada = preflight("http://localhost:5173")
    estranha = preflight("https://site-estranho.example")

    assert liberada.headers["access-control-allow-origin"] == "http://localhost:5173"
    assert "access-control-allow-origin" not in estranha.headers
