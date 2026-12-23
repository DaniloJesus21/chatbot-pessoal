"""Limite de perguntas por IP, para ninguém gastar toda a cota da IA.

Janela deslizante em memória: guardamos o horário das últimas perguntas de
cada IP e recusamos quando já há N perguntas no último minuto.

Limitações (aceitas neste projeto): a memória zera quando o servidor reinicia
e não é compartilhada entre várias cópias do servidor.
"""

import time
from collections import defaultdict, deque
from threading import Lock


class LimitePorIP:
    def __init__(self, maximo: int, janela_segundos: float = 60, relogio=time.monotonic):
        self.maximo = maximo
        self.janela = janela_segundos
        self.relogio = relogio  # recebido de fora para os testes controlarem o tempo
        self.pedidos: dict[str, deque[float]] = defaultdict(deque)
        # O FastAPI roda rotas "def" em várias threads; o Lock evita que duas
        # perguntas do mesmo IP mexam na lista ao mesmo tempo.
        self.trava = Lock()

    def permitir(self, ip: str) -> float:
        """Registra o pedido. Devolve 0 se pode, ou quantos segundos esperar."""
        agora = self.relogio()
        with self.trava:
            horarios = self.pedidos[ip]
            while horarios and agora - horarios[0] >= self.janela:
                horarios.popleft()  # esquece pedidos de fora da janela
            if len(horarios) >= self.maximo:
                return self.janela - (agora - horarios[0])
            horarios.append(agora)
            return 0
