"""Testes do limite por IP, com um relógio controlado pelo teste."""

from app.limite import LimitePorIP


class RelogioFalso:
    def __init__(self):
        self.agora = 0.0

    def __call__(self):
        return self.agora


def test_bloqueia_depois_do_maximo_e_libera_quando_a_janela_passa():
    relogio = RelogioFalso()
    limite = LimitePorIP(maximo=2, janela_segundos=60, relogio=relogio)

    assert limite.permitir("1.1.1.1") == 0
    relogio.agora = 10
    assert limite.permitir("1.1.1.1") == 0
    assert limite.permitir("1.1.1.1") == 50  # o 1º pedido (segundo 0) sai em 50s

    relogio.agora = 60  # o pedido do segundo 0 saiu da janela
    assert limite.permitir("1.1.1.1") == 0


def test_cada_ip_tem_o_seu_limite():
    limite = LimitePorIP(maximo=1, relogio=RelogioFalso())

    assert limite.permitir("1.1.1.1") == 0
    assert limite.permitir("1.1.1.1") > 0
    assert limite.permitir("2.2.2.2") == 0
