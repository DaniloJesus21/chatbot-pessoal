"""Testes de POST /documentos (extração de texto de PDF, Word e .txt)."""

import tempfile
from io import BytesIO
from pathlib import Path

import pytest
from docx import Document
from pypdf import PdfReader, PdfWriter

from app import config

ARQUIVOS = Path(__file__).parent / "arquivos"
PDF_COM_TEXTO = (ARQUIVOS / "pizzaria.pdf").read_bytes()


def enviar(cliente, conteudo: bytes, nome: str):
    return cliente.post(
        "/documentos",
        params={"nome": nome},
        content=conteudo,
        headers={"Content-Type": "application/octet-stream"},
    )


def criar_docx(*paragrafos, tabela=None) -> bytes:
    documento = Document()
    for paragrafo in paragrafos:
        documento.add_paragraph(paragrafo)
    if tabela:
        celulas = documento.add_table(rows=len(tabela), cols=len(tabela[0]))
        for i, linha in enumerate(tabela):
            for j, valor in enumerate(linha):
                celulas.cell(i, j).text = valor
    arquivo = BytesIO()
    documento.save(arquivo)
    return arquivo.getvalue()


def criar_pdf(senha=None, sem_texto=False) -> bytes:
    escritor = PdfWriter()
    if sem_texto:
        escritor.add_blank_page(width=595, height=842)  # como um PDF escaneado: sem texto
    else:
        for pagina in PdfReader(BytesIO(PDF_COM_TEXTO)).pages:
            escritor.add_page(pagina)
    if senha:
        escritor.encrypt(senha)
    arquivo = BytesIO()
    escritor.write(arquivo)
    return arquivo.getvalue()


# ---------- Casos que funcionam ----------


def test_extrai_texto_de_pdf_com_varias_paginas(cliente):
    resposta = enviar(cliente, PDF_COM_TEXTO, "pizzaria.pdf")

    assert resposta.status_code == 200
    dados = resposta.json()
    assert dados["nome"] == "pizzaria.pdf"
    assert "Pizzaria Forno a Lenha" in dados["texto"]
    assert "Pizza grande: R$ 60,00." in dados["texto"]  # segunda página
    assert dados["caracteres"] == len(dados["texto"])


def test_extrai_paragrafos_e_tabelas_do_word(cliente):
    conteudo = criar_docx(
        "Academia Exemplo",
        "Abrimos às 6h.",
        tabela=[["Plano", "Preço"], ["Mensal", "R$ 99,00"]],
    )

    dados = enviar(cliente, conteudo, "academia.docx").json()

    assert "Abrimos às 6h." in dados["texto"]
    assert "Mensal | R$ 99,00" in dados["texto"]


def test_extrai_txt_em_utf8_e_limpa_linhas_em_branco(cliente):
    conteudo = "\ufeffClínica Exemplo  \r\n\r\n\r\n\r\nAtendemos às 8h.".encode()

    dados = enviar(cliente, conteudo, "clinica.txt").json()

    assert dados["texto"] == "Clínica Exemplo\n\nAtendemos às 8h."


def test_pdf_protegido_sem_senha_de_abertura_funciona(cliente):
    # Senha vazia: o PDF tem restrições, mas abre sem pedir senha
    assert enviar(cliente, criar_pdf(senha=""), "aberto.pdf").status_code == 200


# ---------- Casos recusados ----------


@pytest.mark.parametrize(
    ("conteudo", "nome", "status", "trecho"),
    [
        (b"", "vazio.pdf", 422, "vazio"),
        (b"MZ\x90\x00programa", "virus.pdf", 415, "Formato não suportado"),  # .exe renomeado
        (b"PK\x03\x04qualquer coisa", "falso.docx", 415, "Formato não suportado"),
        (b"\xd0\xcf\x11\xe0", "antigo.doc", 415, ".doc antigos"),
        (b"imagem", "foto.png", 415, "Formato não suportado"),
        (b"texto\x00binario", "falso.txt", 415, "Formato não suportado"),
        ("café".encode("latin-1"), "ansi.txt", 415, "UTF-8"),
        (b"%PDF-1.4\nisto nao e um pdf de verdade", "quebrado.pdf", 422, "corrompido"),
        (b"   \n\n  ", "branco.txt", 422, "não tem texto"),
    ],
)
def test_recusa_arquivos_invalidos(cliente, conteudo, nome, status, trecho):
    resposta = enviar(cliente, conteudo, nome)

    assert resposta.status_code == status
    assert trecho in resposta.json()["detail"]


def test_recusa_pdf_escaneado(cliente):
    resposta = enviar(cliente, criar_pdf(sem_texto=True), "escaneado.pdf")

    assert resposta.status_code == 422
    assert "escaneado" in resposta.json()["detail"]


def test_recusa_pdf_com_senha(cliente):
    resposta = enviar(cliente, criar_pdf(senha="segredo"), "protegido.pdf")

    assert resposta.status_code == 422
    assert "senha" in resposta.json()["detail"]


def test_recusa_word_corrompido(cliente):
    docx = criar_docx("Texto")
    corrompido = docx[: len(docx) // 2]  # cortado no meio

    resposta = enviar(cliente, corrompido, "cortado.docx")

    assert resposta.status_code in (415, 422)


def test_recusa_arquivo_grande_demais(cliente, monkeypatch):
    monkeypatch.setattr(config, "MAX_ARQUIVO_BYTES", 1000)

    resposta = enviar(cliente, b"a" * 1001, "grande.txt")

    assert resposta.status_code == 413
    assert "MB" in resposta.json()["detail"]


def test_recusa_texto_longo_demais(cliente):
    resposta = enviar(cliente, b"a" * (config.MAX_DOCUMENTO + 1), "longo.txt")

    assert resposta.status_code == 422
    assert "50.000" in resposta.json()["detail"]


def test_exige_o_nome_do_arquivo(cliente):
    resposta = cliente.post("/documentos", content=PDF_COM_TEXTO)

    assert resposta.status_code == 422


def test_nao_salva_nada_no_disco(cliente, tmp_path, monkeypatch):
    # Muda a pasta de trabalho e a pasta temporária para uma pasta vazia;
    # depois do envio, ela continua vazia.
    monkeypatch.chdir(tmp_path)
    monkeypatch.setattr(tempfile, "tempdir", str(tmp_path))  # onde o Python cria temporários

    enviar(cliente, PDF_COM_TEXTO, "pizzaria.pdf")

    assert list(tmp_path.iterdir()) == []
