import { describe, expect, it } from "vitest";

import { respostaPadrao } from "../data";
import { encontrarItem, gerarResposta, normalizarTexto } from "./gerarResposta";

// Base pequena e previsível, para os testes não dependerem do data.js
const baseDeTeste = [
  { gatilhos: ["oi", "olá"], resposta: "saudação" },
  { gatilhos: ["tudo bem"], resposta: "estou bem" },
  { gatilhos: ["que horas são"], resposta: () => "hora calculada" },
];

describe("normalizarTexto", () => {
  it("tira acentos, maiúsculas, pontuação e espaços repetidos", () => {
    expect(normalizarTexto("  Olá,   TUDO bem?! ")).toBe("ola tudo bem");
  });
});

describe("gerarResposta", () => {
  it("ignora acentos", () => {
    expect(gerarResposta("ola", baseDeTeste)).toBe("saudação");
    expect(gerarResposta("Que horas sao", baseDeTeste)).toBe("hora calculada");
  });

  it("ignora maiúsculas", () => {
    expect(gerarResposta("OI", baseDeTeste)).toBe("saudação");
    expect(gerarResposta("TuDo BeM", baseDeTeste)).toBe("estou bem");
  });

  it("escolhe o gatilho mais longo quando mais de um casa", () => {
    // "oi" e "tudo bem" aparecem; "tudo bem" é mais específico
    expect(gerarResposta("Oi, tudo bem?", baseDeTeste)).toBe("estou bem");
  });

  it('só casa palavras inteiras: "oito" não ativa "oi"', () => {
    expect(encontrarItem("oito", baseDeTeste)).toBeNull();
    expect(encontrarItem("biscoito", baseDeTeste)).toBeNull();
  });

  it("chama a resposta quando ela é uma função", () => {
    expect(gerarResposta("que horas são?", baseDeTeste)).toBe("hora calculada");
  });

  it("devolve a resposta padrão quando nada casa", () => {
    expect(gerarResposta("abacaxi")).toBe(respostaPadrao);
    expect(gerarResposta("abacaxi", baseDeTeste)).toBe(respostaPadrao);
  });

  it("aceita uma base customizada e uma resposta padrão customizada", () => {
    const base = [{ gatilhos: ["pix"], resposta: "Aceitamos Pix." }];
    expect(gerarResposta("vocês aceitam pix?", base)).toBe("Aceitamos Pix.");
    expect(gerarResposta("cartão?", base, "Não sei.")).toBe("Não sei.");
  });

  it("usa o data.js quando nenhuma base é passada", () => {
    expect(gerarResposta("oi")).toMatch(/^Oi!/);
    expect(gerarResposta("cara ou coroa")).toMatch(/^Deu (cara|coroa)!$/);
  });
});
