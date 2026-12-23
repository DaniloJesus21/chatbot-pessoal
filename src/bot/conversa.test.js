import { describe, expect, it } from "vitest";

import { estadoInicial, montarHistorico, reduzirConversa } from "./conversa";

// Aplica várias ações em sequência, como o useReducer faria
function aplicar(...acoes) {
  return acoes.reduce(reduzirConversa, estadoInicial);
}

const erroDeRede = { mensagem: "Servidor fora do ar", pergunta: "Aceita Pix?", historico: [] };

describe("reduzirConversa", () => {
  it("enviar coloca a pergunta na lista e espera a resposta", () => {
    const estado = aplicar({ tipo: "enviar", id: "1", texto: "Aceita Pix?" });

    expect(estado.mensagens.at(-1)).toEqual({ id: "1", texto: "Aceita Pix?", remetente: "usuario" });
    expect(estado.aguardando).toBe(true);
  });

  it("responder coloca a resposta do bot e para de esperar", () => {
    const estado = aplicar(
      { tipo: "enviar", id: "1", texto: "Aceita Pix?" },
      { tipo: "responder", id: "2", texto: "Sim!" },
    );

    expect(estado.mensagens.at(-1)).toEqual({ id: "2", texto: "Sim!", remetente: "bot" });
    expect(estado.aguardando).toBe(false);
  });

  it("falhar guarda o erro sem perder a pergunta", () => {
    const estado = aplicar(
      { tipo: "enviar", id: "1", texto: "Aceita Pix?" },
      { tipo: "falhar", erro: erroDeRede },
    );

    expect(estado.mensagens.at(-1).texto).toBe("Aceita Pix?");
    expect(estado.erro).toEqual(erroDeRede);
    expect(estado.aguardando).toBe(false);
  });

  it("tentar de novo apaga o erro e volta a esperar, sem repetir a pergunta", () => {
    const antes = aplicar(
      { tipo: "enviar", id: "1", texto: "Aceita Pix?" },
      { tipo: "falhar", erro: erroDeRede },
    );
    const depois = reduzirConversa(antes, { tipo: "tentar_de_novo" });

    expect(depois.erro).toBeNull();
    expect(depois.aguardando).toBe(true);
    expect(depois.mensagens).toHaveLength(antes.mensagens.length);
  });

  it("enviar uma pergunta nova apaga o erro anterior", () => {
    const estado = aplicar(
      { tipo: "enviar", id: "1", texto: "Aceita Pix?" },
      { tipo: "falhar", erro: erroDeRede },
      { tipo: "enviar", id: "2", texto: "Qual o endereço?" },
    );

    expect(estado.erro).toBeNull();
  });

  it("avisar cria uma mensagem local do bot", () => {
    const estado = aplicar({ tipo: "avisar", id: "1", texto: "Li o documento." });

    expect(estado.mensagens.at(-1)).toMatchObject({ remetente: "bot", local: true });
  });

  it("limpar volta ao estado inicial", () => {
    const estado = aplicar(
      { tipo: "enviar", id: "1", texto: "Oi" },
      { tipo: "falhar", erro: erroDeRede },
      { tipo: "limpar" },
    );

    expect(estado).toBe(estadoInicial);
  });

  it("recusa ações desconhecidas", () => {
    expect(() => aplicar({ tipo: "voar" })).toThrow(/desconhecida/);
  });
});

describe("montarHistorico", () => {
  it("converte para o formato do back-end e ignora mensagens locais", () => {
    const mensagens = [
      { id: "a", texto: "Boas-vindas", remetente: "bot", local: true },
      { id: "b", texto: "Oi", remetente: "usuario" },
      { id: "c", texto: "Olá!", remetente: "bot" },
    ];

    expect(montarHistorico(mensagens)).toEqual([
      { papel: "usuario", texto: "Oi" },
      { papel: "bot", texto: "Olá!" },
    ]);
  });

  it("manda só as 10 últimas mensagens, com até 1000 caracteres", () => {
    const mensagens = Array.from({ length: 15 }, (_, i) => ({
      id: String(i),
      texto: i === 14 ? "x".repeat(1500) : `mensagem ${i}`,
      remetente: i % 2 ? "bot" : "usuario",
    }));

    const historico = montarHistorico(mensagens);

    expect(historico).toHaveLength(10);
    expect(historico[0].texto).toBe("mensagem 5");
    expect(historico.at(-1).texto).toHaveLength(1000);
  });
});
