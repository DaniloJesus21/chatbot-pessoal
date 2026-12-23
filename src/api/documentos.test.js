import { afterEach, describe, expect, it, vi } from "vitest";

import { enviarDocumento } from "./documentos";

function respostaJson(status, corpo) {
  return new Response(JSON.stringify(corpo), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("enviarDocumento", () => {
  it("envia o arquivo no corpo e o nome na URL", async () => {
    const fetchFalso = vi
      .fn()
      .mockResolvedValue(respostaJson(200, { nome: "menu café.pdf", texto: "Abrimos às 8h.", caracteres: 14 }));
    vi.stubGlobal("fetch", fetchFalso);
    const arquivo = new File(["%PDF-1.4"], "menu café.pdf", { type: "application/pdf" });

    const documento = await enviarDocumento(arquivo);

    expect(documento.texto).toBe("Abrimos às 8h.");
    const [url, opcoes] = fetchFalso.mock.calls[0];
    expect(url).toBe("http://localhost:8000/documentos?nome=menu%20caf%C3%A9.pdf");
    expect(opcoes.method).toBe("POST");
    expect(opcoes.body).toBe(arquivo);
  });

  it("recusa arquivo grande sem enviar nada", async () => {
    const fetchFalso = vi.fn();
    vi.stubGlobal("fetch", fetchFalso);
    const grande = new File([new Uint8Array(5 * 1024 * 1024 + 1)], "grande.pdf");

    const erro = await enviarDocumento(grande).catch((e) => e);

    expect(erro.tipo).toBe("arquivo");
    expect(erro.message).toMatch(/5 MB/);
    expect(fetchFalso).not.toHaveBeenCalled();
  });

  it("mostra a mensagem do back-end para arquivos recusados", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        respostaJson(422, { detail: "Não encontrei texto neste PDF. Ele parece ser escaneado." }),
      ),
    );

    const erro = await enviarDocumento(new File(["x"], "scan.pdf")).catch((e) => e);

    expect(erro.message).toMatch(/escaneado/);
  });
});
