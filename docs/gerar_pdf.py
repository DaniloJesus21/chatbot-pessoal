"""Gera docs/chatbot-pessoal-features.pdf a partir do .md de mesmo nome.

O PDF é só uma cópia do .md para leitura.

Como usar (uma vez):
    python -m venv .venv-docs
    .venv-docs/Scripts/pip install -r docs/requirements.txt   (Windows)
    .venv-docs/bin/pip install -r docs/requirements.txt       (Linux/macOS)

Depois, sempre que o .md mudar:
    .venv-docs/Scripts/python docs/gerar_pdf.py

Como funciona: o pacote `markdown` transforma o .md em HTML, e o Chromium
(via Playwright) "imprime" esse HTML em PDF, como o Ctrl+P do navegador.
"""

import base64
import re
from pathlib import Path

import markdown
from playwright.sync_api import sync_playwright

PASTA = Path(__file__).resolve().parent
ORIGEM = PASTA / "chatbot-pessoal-features.md"
DESTINO = PASTA / "chatbot-pessoal-features.pdf"
TITULO = "Chatbot Pessoal: features e mudanças"

ESTILO = """
@page { size: A4; margin: 18mm 18mm 20mm; }
body { font: 10.5pt/1.55 "Segoe UI", Inter, Arial, sans-serif; color: #1a1f29; }
h1 { font-size: 22pt; margin: 0 0 4pt; color: #0f141d; }
h2 { font-size: 15pt; margin: 22pt 0 6pt; padding-bottom: 3pt;
     border-bottom: 1px solid #d5dae3; color: #0f141d; break-after: avoid; }
h3 { font-size: 11.5pt; margin: 14pt 0 4pt; color: #2f6fe4; break-after: avoid; }
h4 { font-size: 10.5pt; margin: 10pt 0 2pt; break-after: avoid; }
p, ul, ol { margin: 0 0 6pt; }
li { margin-bottom: 2pt; }
a { color: #2f6fe4; text-decoration: none; }
code { font: 9pt Consolas, "JetBrains Mono", monospace; background: #f3f5f9;
       padding: 0 3px; border-radius: 3px; }
pre { background: #f3f5f9; border: 1px solid #d5dae3; border-radius: 6px;
      padding: 8px 10px; white-space: pre-wrap; break-inside: avoid; }
pre code { background: none; padding: 0; }
table { width: 100%; border-collapse: collapse; margin: 4pt 0 10pt; font-size: 9.5pt; }
th { background: #0f141d; color: #fff; text-align: left; }
th, td { border: 1px solid #d5dae3; padding: 4pt 6pt; vertical-align: top; }
tr:nth-child(even) td { background: #f7f8fb; }
tr, img { break-inside: avoid; }
img { max-width: 100%; max-height: 120mm; display: block; margin: 6pt auto 2pt;
      border: 1px solid #d5dae3; border-radius: 6px; }
img + em, p > em:only-child { display: block; text-align: center; color: #5b6472; font-size: 9pt; }
blockquote { margin: 6pt 0; padding: 4pt 10pt; border-left: 3px solid #2f6fe4;
             background: #f3f5f9; color: #333; }
hr { border: none; border-top: 1px solid #d5dae3; margin: 16pt 0; }
"""

RODAPE = """
<div style="font: 8pt Arial, sans-serif; color: #5b6472; width: 100%;
            padding: 0 18mm; display: flex; justify-content: space-between;">
  <span>{titulo}</span>
  <span>página <span class="pageNumber"></span> de <span class="totalPages"></span></span>
</div>
"""


def embutir_imagens(html: str) -> str:
    """Troca src="img/x.png" pelo conteúdo da imagem em base64.

    A página é aberta sem endereço (about:blank), e o Chromium não deixa
    uma página assim ler arquivos do disco. Embutida, a imagem sempre aparece.
    """

    def embutir(achado):
        dados = base64.b64encode((PASTA / achado.group(1)).read_bytes()).decode("ascii")
        return f'src="data:image/png;base64,{dados}"'

    return re.sub(r'src="(img/[^"]+\.png)"', embutir, html)


def gerar(texto: str = None, destino: Path = DESTINO, titulo: str = TITULO) -> None:
    """Converte um texto Markdown em PDF (por padrão, o .md das features)."""
    if texto is None:
        texto = ORIGEM.read_text(encoding="utf-8")
    corpo = markdown.markdown(texto, extensions=["tables", "fenced_code", "sane_lists"])
    corpo = embutir_imagens(corpo)

    html = f"""<!doctype html>
<html lang="pt-BR"><head><meta charset="utf-8">
<title>{titulo}</title>
<style>{ESTILO}</style></head>
<body>{corpo}</body></html>"""

    with sync_playwright() as p:
        navegador = p.chromium.launch()
        pagina = navegador.new_page()
        pagina.set_content(html, wait_until="load")
        pagina.pdf(
            path=str(destino),
            format="A4",
            print_background=True,
            display_header_footer=True,
            header_template="<span></span>",
            footer_template=RODAPE.format(titulo=titulo),
            margin={"top": "18mm", "bottom": "20mm", "left": "18mm", "right": "18mm"},
        )
        navegador.close()

    print(f"PDF gerado: {destino}")


if __name__ == "__main__":
    gerar()
