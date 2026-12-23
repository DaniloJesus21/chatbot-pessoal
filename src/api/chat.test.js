import { afterEach, describe, expect, it, vi } from "vitest";

import { ErroApi, perguntar } from "./chat";

// Resposta falsa do fetch com status e corpo JSON
function respostaJson(status, corpo) {
  return new Response(JSON.stringify(corpo), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

// fetch que nunca responde: só termina quando o sinal é abortado (como o real)
function fetchPendurado(_url, { signal }) {
  return new Promise((_resolver, rejeitar) => {
    signal.addEventListener("abort", () => rejeitar(new DOMException("abortado", "AbortError")));
  });
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("perguntar", () => {
  it("envia pergunta, documento e histórico e devolve a resposta", async () => {
    const fetchFalso = vi.fn().mockResolvedValue(respostaJson(200, { resposta: "Abrimos às 9h." }));
    vi.stubGlobal("fetch", fetchFalso);

    const historico = [{ papel: "usuario", texto: "Oi" }];
    const resposta = await perguntar({ pergunta: "Que horas abre?", documento: "Doc", historico });

    expect(resposta).toBe("Abrimos às 9h.");
    const [url, opcoes] = fetchFalso.mock.calls[0];
    expect(url).toBe("http://localhost:8000/chat");
    expect(opcoes.method).toBe("POST");
    expect(JSON.parse(opcoes.body)).toEqual({
      pergunta: "Que horas abre?",
      documento: "Doc",
      historico,
    });
  });

  it("usa a mensagem que o back-end manda em detail", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(respostaJson(503, { detail: "A IA está sobrecarregada agora." })),
    );

    const erro = await perguntar({ pergunta: "oi" }).catch((e) => e);

    expect(erro).toBeInstanceOf(ErroApi);
    expect(erro.tipo).toBe("servidor");
    expect(erro.message).toBe("A IA está sobrecarregada agora.");
  });

  it("explica o erro 422 de validação", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(respostaJson(422, { detail: [{}] })));

    const erro = await perguntar({ pergunta: "oi" }).catch((e) => e);

    expect(erro.message).toMatch(/tamanho permitido/);
  });

  it("tem mensagem genérica quando o erro não vem em JSON", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response("pane", { status: 500 })));

    const erro = await perguntar({ pergunta: "oi" }).catch((e) => e);

    expect(erro.message).toMatch(/erro 500/);
  });

  it("avisa quando o servidor está fora do ar", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new TypeError("Failed to fetch")));

    const erro = await perguntar({ pergunta: "oi" }).catch((e) => e);

    expect(erro.tipo).toBe("rede");
    expect(erro.message).toMatch(/Não consegui falar com o servidor/);
  });

  it("desiste quando passa do tempo limite", async () => {
    vi.stubGlobal("fetch", vi.fn(fetchPendurado));

    const erro = await perguntar({ pergunta: "oi", tempoLimiteMs: 20 }).catch((e) => e);

    expect(erro.tipo).toBe("tempo");
  });

  it("para quando o usuário cancela", async () => {
    vi.stubGlobal("fetch", vi.fn(fetchPendurado));
    const controle = new AbortController();

    const promessa = perguntar({ pergunta: "oi", sinal: controle.signal });
    controle.abort();
    const erro = await promessa.catch((e) => e);

    expect(erro.tipo).toBe("cancelado");
  });

  it("recusa uma resposta sem o campo resposta", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(respostaJson(200, { outra: "coisa" })));

    const erro = await perguntar({ pergunta: "oi" }).catch((e) => e);

    expect(erro.message).toMatch(/inesperada/);
  });
});
