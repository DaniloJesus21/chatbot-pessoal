"""Única parte do código que conhece o Gemini.

Para trocar de provedor (Anthropic, OpenAI...), basta reescrever este arquivo
mantendo a mesma função: responder(instrucoes, conversa) -> texto.
"""

from google import genai
from google.genai import errors, types

from app import config


class ErroIA(Exception):
    """Falha ao falar com a IA, já com uma mensagem que pode ir para o usuário."""

    def __init__(self, mensagem: str, status: int = 502):
        super().__init__(mensagem)
        self.mensagem = mensagem
        self.status = status


_cliente: genai.Client | None = None


def _obter_cliente() -> genai.Client:
    """Cria o cliente só na primeira pergunta (e só se houver chave)."""
    global _cliente
    if not config.GEMINI_API_KEY:
        raise ErroIA("A IA não está configurada no servidor.", status=503)
    if _cliente is None:
        _cliente = genai.Client(
            api_key=config.GEMINI_API_KEY,
            http_options=types.HttpOptions(timeout=config.TEMPO_LIMITE_IA_MS),
        )
    return _cliente


def responder(instrucoes: str, conversa: list[dict]) -> str:
    """Envia instruções + conversa ao Gemini e devolve o texto da resposta."""
    cliente = _obter_cliente()
    try:
        resposta = cliente.models.generate_content(
            model=config.GEMINI_MODELO,
            contents=conversa,
            config=types.GenerateContentConfig(
                system_instruction=instrucoes,
                # O limite inclui o "raciocínio" do modelo; 1024 sobra para 3 frases
                max_output_tokens=1024,
                # Pouco raciocínio: a resposta está no documento, e fica mais rápido
                thinking_config=types.ThinkingConfig(thinking_level="low"),
            ),
        )
    except errors.APIError as erro:
        if erro.code == 429:
            raise ErroIA(
                "Muitas perguntas ao mesmo tempo. Tente de novo em um minuto.", status=503
            ) from erro
        if erro.code in (503, 504):  # modelo sobrecarregado do lado do Google
            raise ErroIA(
                "A IA está sobrecarregada agora. Tente de novo em instantes.", status=503
            ) from erro
        raise ErroIA("O serviço de IA falhou. Tente de novo em instantes.") from erro
    except Exception as erro:  # rede fora do ar, tempo esgotado...
        raise ErroIA("Não foi possível falar com o serviço de IA.") from erro

    texto = (resposta.text or "").strip()
    if not texto:
        raise ErroIA("A IA não devolveu uma resposta. Tente perguntar de outro jeito.")
    return texto
