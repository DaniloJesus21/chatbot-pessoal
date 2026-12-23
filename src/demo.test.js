import { readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

import { NOME_EXEMPLO, PERGUNTAS_SUGERIDAS, documentoEmUso } from "./demo";

// O mesmo texto que o back-end usa quando não há documento importado
const barbearia = readFileSync(
  new URL("../backend/app/documentos/barbearia.txt", import.meta.url),
  "utf-8",
);

describe("documentoEmUso", () => {
  it("sem documento importado, usa o exemplo da barbearia", () => {
    expect(documentoEmUso(null)).toEqual({ nome: NOME_EXEMPLO, exemplo: true });
  });

  it("com documento importado, mostra o nome do arquivo", () => {
    const conhecimento = { nome: "cardapio.pdf", texto: "Pizza: R$ 60,00" };
    expect(documentoEmUso(conhecimento)).toEqual({ nome: "cardapio.pdf", exemplo: false });
  });
});

// Se alguém editar o texto da barbearia no back-end, estes testes avisam
// que as perguntas sugeridas deixaram de fazer sentido.
describe("perguntas sugeridas e texto da barbearia", () => {
  it("o nome mostrado na tela é o do documento", () => {
    expect(barbearia).toContain(NOME_EXEMPLO);
  });

  it("as três primeiras perguntas têm resposta no documento", () => {
    expect(PERGUNTAS_SUGERIDAS.slice(0, 3)).toEqual([
      "Quanto custa o corte?",
      "Que horas vocês abrem?",
      "Aceita Pix?",
    ]);
    expect(barbearia).toContain("Corte de cabelo: R$ 45,00");
    expect(barbearia).toContain("Terça a sexta: das 9h às 20h");
    expect(barbearia).toContain("Aceitamos Pix");
  });

  it("a última pergunta, de propósito, não tem resposta no documento", () => {
    expect(PERGUNTAS_SUGERIDAS.at(-1)).toBe("Vocês têm estacionamento?");
    expect(barbearia.toLowerCase()).not.toContain("estacion");
  });
});
