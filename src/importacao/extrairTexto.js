// extrairTexto.js — lê um arquivo escolhido pelo usuário e devolve texto puro.
//
// As bibliotecas de PDF e Word são grandes, então só são baixadas (import()
// dinâmico) quando alguém importa um arquivo desse tipo.

const TAMANHO_MAXIMO_MB = 10;

// Erro com mensagem pronta para mostrar ao usuário
export class ErroImportacao extends Error {}

export async function extrairTexto(arquivo) {
  if (arquivo.size > TAMANHO_MAXIMO_MB * 1024 * 1024) {
    throw new ErroImportacao(`O arquivo passa de ${TAMANHO_MAXIMO_MB} MB.`);
  }

  const extensao = arquivo.name.split(".").pop().toLowerCase();
  let texto;

  switch (extensao) {
    case "pdf":
      texto = await lerPdf(arquivo);
      break;
    case "docx":
      texto = await lerWord(arquivo);
      break;
    case "txt":
    case "md":
      texto = await arquivo.text();
      break;
    case "doc":
      throw new ErroImportacao(
        'Arquivos .doc antigos não são suportados. No Word, use "Salvar como" .docx e importe de novo.',
      );
    default:
      throw new ErroImportacao("Formato não suportado. Use PDF, Word (.docx) ou .txt.");
  }

  if (texto.trim() === "") {
    throw new ErroImportacao(
      extensao === "pdf"
        ? "Não encontrei texto neste PDF. Ele pode ser uma imagem escaneada."
        : "O arquivo está vazio.",
    );
  }

  return texto;
}

// O mammoth converte o Word em HTML; daqui tiramos o texto de cada parágrafo.
// (O extractRawText do mammoth perde as quebras de linha dentro do parágrafo.)
async function lerWord(arquivo) {
  const { default: mammoth } = await import("mammoth");
  const { value: html } = await mammoth.convertToHtml({
    arrayBuffer: await arquivo.arrayBuffer(),
  });

  const documento = new DOMParser().parseFromString(html, "text/html");
  documento.querySelectorAll("br").forEach((quebra) => quebra.replaceWith("\n"));

  return [...documento.body.querySelectorAll("p, li, h1, h2, h3, h4, h5, h6")]
    .map((bloco) => bloco.textContent.trim())
    .filter((texto) => texto !== "")
    .join("\n\n");
}

async function lerPdf(arquivo) {
  const pdfjs = await import("pdfjs-dist");
  const { default: urlDoWorker } = await import("pdfjs-dist/build/pdf.worker.min.mjs?url");
  pdfjs.GlobalWorkerOptions.workerSrc = urlDoWorker;

  const dados = new Uint8Array(await arquivo.arrayBuffer());
  const tarefa = pdfjs.getDocument({ data: dados });

  try {
    const pdf = await tarefa.promise;
    const paginas = [];

    for (let numero = 1; numero <= pdf.numPages; numero++) {
      const pagina = await pdf.getPage(numero);
      const conteudo = await pagina.getTextContent();
      paginas.push(montarTextoDaPagina(conteudo.items));
    }

    return paginas.join("\n\n");
  } finally {
    // Libera o worker e a memória do PDF, mesmo se deu erro
    await tarefa.destroy();
  }
}

// O PDF entrega pedaços de texto com posição. Aqui eles viram linhas, e as
// linhas viram parágrafos:
// - espaço vertical grande entre linhas = novo parágrafo (linha em branco);
// - linha bem mais curta que as outras = quebra proposital (título, item);
// - linha cheia = continuação da frase na linha seguinte (junta com espaço).
function montarTextoDaPagina(itens) {
  const linhas = [];
  let atual = { texto: "", y: null, altura: 0 };

  for (const item of itens) {
    if (atual.y === null && item.str.trim() !== "") {
      atual.y = item.transform[5];
      atual.altura = item.height;
    }
    atual.texto += item.str;
    if (item.hasEOL) {
      linhas.push(atual);
      atual = { texto: "", y: null, altura: 0 };
    }
  }
  if (atual.texto.trim() !== "") {
    linhas.push(atual);
  }

  const visiveis = linhas.filter((linha) => linha.texto.trim() !== "");
  const maiorLinha = Math.max(0, ...visiveis.map((linha) => linha.texto.trim().length));
  let texto = "";

  visiveis.forEach((linha, indice) => {
    const conteudo = linha.texto.trim();
    if (indice > 0) {
      const anterior = visiveis[indice - 1];
      const distancia = Math.abs(anterior.y - linha.y);
      const alturaLinha = anterior.altura || linha.altura || 12;

      if (distancia > alturaLinha * 1.8) {
        texto += "\n\n";
      } else if (anterior.texto.trim().length < maiorLinha * 0.6) {
        texto += "\n";
      } else {
        texto += " ";
      }
    }
    texto += conteudo;
  });

  return texto;
}
