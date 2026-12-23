import { describe, expect, it } from "vitest";

import { montarUrlApi } from "./cliente";

describe("montarUrlApi", () => {
  it("usa o endereço configurado", () => {
    expect(montarUrlApi("https://api.exemplo.com")).toBe("https://api.exemplo.com");
  });

  it("tira a barra do fim e os espaços, comuns ao colar o endereço", () => {
    expect(montarUrlApi(" https://api.exemplo.com/ ")).toBe("https://api.exemplo.com");
  });

  it("sem endereço, ou com o campo vazio, usa o back-end local", () => {
    expect(montarUrlApi(undefined)).toBe("http://localhost:8000");
    expect(montarUrlApi("")).toBe("http://localhost:8000");
  });
});
