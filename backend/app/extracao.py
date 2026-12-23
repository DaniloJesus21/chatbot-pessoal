"""Extrai o texto de um arquivo enviado (PDF, Word .docx ou .txt).

Tudo acontece em memória: o arquivo nunca é salvo no servidor.
O tipo é conferido pelo conteúdo (os primeiros bytes), não só pela extensão:
um programa renomeado para .pdf é recusado.
"""

import re
import zipfile
from io import BytesIO

from docx import Document
from pypdf import PdfReader

from app import config


class ErroDocumento(Exception):
    """Arquivo que não pode ser usado, com uma mensagem pronta para o usuário."""

    def __init__(self, mensagem: str, status: int = 422):
        super().__init__(mensagem)
        self.mensagem = mensagem
        self.status = status


FORMATO_INVALIDO = "Formato não suportado. Envie um PDF com texto, um Word (.docx) ou um .txt."


def detectar_tipo(conteudo: bytes, nome: str) -> str:
    """Descobre o tipo real do arquivo: "pdf", "docx" ou "txt"."""
    extensao = nome.rsplit(".", 1)[-1].lower() if "." in nome else ""

    if extensao == "doc":
        raise ErroDocumento(
            'Arquivos .doc antigos não são suportados. No Word, use "Salvar como" .docx.', 415
        )
    # Todo PDF começa com "%PDF-"
    if conteudo.startswith(b"%PDF-"):
        return "pdf"
    # Um .docx é um arquivo ZIP que contém word/document.xml
    if conteudo.startswith(b"PK\x03\x04") and _eh_docx(conteudo):
        return "docx"
    # Texto puro não tem assinatura: aceitamos se a extensão for .txt e não houver bytes nulos
    if extensao == "txt" and b"\x00" not in conteudo:
        return "txt"
    raise ErroDocumento(FORMATO_INVALIDO, 415)


def _eh_docx(conteudo: bytes) -> bool:
    try:
        with zipfile.ZipFile(BytesIO(conteudo)) as pacote:
            return "word/document.xml" in pacote.namelist()
    except zipfile.BadZipFile:
        return False


def _ler_pdf(conteudo: bytes) -> str:
    try:
        leitor = PdfReader(BytesIO(conteudo))
        if leitor.is_encrypted and not leitor.decrypt(""):
            raise ErroDocumento("Este PDF é protegido por senha. Remova a senha e envie de novo.")
        if len(leitor.pages) > config.MAX_PAGINAS_PDF:
            raise ErroDocumento(f"O PDF passa de {config.MAX_PAGINAS_PDF} páginas.")
        paginas = [pagina.extract_text() or "" for pagina in leitor.pages]
    except ErroDocumento:
        raise
    except Exception as erro:  # o pypdf lança vários tipos de erro para arquivos quebrados
        raise ErroDocumento("Não consegui ler este PDF. Ele pode estar corrompido.") from erro

    texto = "\n\n".join(paginas)
    if not texto.strip():
        raise ErroDocumento(
            "Não encontrei texto neste PDF. Ele parece ser escaneado (só imagem). "
            "Envie um PDF com texto selecionável ou um Word."
        )
    return texto


def _ler_docx(conteudo: bytes) -> str:
    try:
        documento = Document(BytesIO(conteudo))
    except Exception as erro:
        raise ErroDocumento("Não consegui ler este Word. Ele pode estar corrompido.") from erro

    linhas = [paragrafo.text for paragrafo in documento.paragraphs]
    # Tabelas (comuns em listas de preços) não aparecem em .paragraphs
    for tabela in documento.tables:
        for linha in tabela.rows:
            linhas.append(" | ".join(celula.text.strip() for celula in linha.cells))
    return "\n".join(linhas)


def _ler_txt(conteudo: bytes) -> str:
    try:
        return conteudo.decode("utf-8-sig")  # -sig: ignora a marca BOM do Bloco de Notas
    except UnicodeDecodeError as erro:
        raise ErroDocumento(
            "Não consegui ler este .txt. Salve o arquivo com a codificação UTF-8.", 415
        ) from erro


def _limpar(texto: str) -> str:
    """Tira espaços no fim das linhas e junta linhas em branco repetidas."""
    texto = texto.replace("\r\n", "\n").replace("\r", "\n")
    texto = "\n".join(linha.rstrip() for linha in texto.split("\n"))
    return re.sub(r"\n{3,}", "\n\n", texto).strip()


LEITORES = {"pdf": _ler_pdf, "docx": _ler_docx, "txt": _ler_txt}


def extrair_texto(conteudo: bytes, nome: str) -> str:
    if not conteudo:
        raise ErroDocumento("O arquivo está vazio.")

    tipo = detectar_tipo(conteudo, nome)
    texto = _limpar(LEITORES[tipo](conteudo))

    if not texto:
        raise ErroDocumento("O arquivo não tem texto.")
    if len(texto) > config.MAX_DOCUMENTO:
        raise ErroDocumento(
            f"O documento tem {_milhar(len(texto))} caracteres; o limite é "
            f"{_milhar(config.MAX_DOCUMENTO)}. Envie um arquivo menor."
        )
    return texto


def _milhar(numero: int) -> str:
    """50000 -> "50.000" (separador de milhar brasileiro)."""
    return f"{numero:,}".replace(",", ".")
