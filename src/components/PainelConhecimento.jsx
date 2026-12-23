import { useRef } from "react";

import { NOME_EXEMPLO } from "../demo";

// Seção do menu: importar, ver e remover o documento que o bot usa.
export default function PainelConhecimento({ conhecimento, status, aviso, aoImportar, aoRemover }) {
  const inputRef = useRef(null);
  const carregando = status === "carregando";

  function aoEscolherArquivo(evento) {
    const arquivo = evento.target.files[0];
    // Limpa o input para o mesmo arquivo poder ser escolhido de novo
    evento.target.value = "";
    if (arquivo) {
      aoImportar(arquivo);
    }
  }

  return (
    <section className="menu-secao" aria-labelledby="titulo-conhecimento">
      <h2 id="titulo-conhecimento">Conhecimento do bot</h2>

      {conhecimento ? (
        <div className="documento">
          <span className="documento-rotulo">Documento ativo</span>
          <strong className="documento-nome" title={conhecimento.nome}>
            {conhecimento.nome}
          </strong>
          <span className="documento-detalhe">
            {conhecimento.texto.length.toLocaleString("pt-BR")} caracteres
          </span>
          <span className="documento-detalhe">
            Importado em{" "}
            {new Date(conhecimento.importadoEm).toLocaleDateString("pt-BR")}
          </span>
        </div>
      ) : (
        <>
          <div className="documento documento-exemplo">
            <span className="documento-rotulo">Exemplo carregado</span>
            <strong className="documento-nome">{NOME_EXEMPLO}</strong>
            <span className="documento-detalhe">Negócio fictício, para testar o chat.</span>
          </div>
          <p className="menu-texto">
            Importe um PDF ou Word para o bot responder sobre o seu negócio.
          </p>
        </>
      )}

      <input
        ref={inputRef}
        type="file"
        accept=".pdf,.docx,.txt,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,text/plain"
        className="sr-only"
        tabIndex={-1}
        aria-hidden="true"
        onChange={aoEscolherArquivo}
      />
      <button
        type="button"
        className={conhecimento ? "botao-secundario" : "botao-primario"}
        onClick={() => inputRef.current.click()}
        disabled={carregando}
      >
        <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
          <path
            d="M12 16V4m0 0l-5 5m5-5l5 5M5 20h14"
            stroke="currentColor"
            strokeWidth="2"
            fill="none"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
        {carregando
          ? "Enviando e lendo..."
          : conhecimento
            ? "Trocar arquivo"
            : "Importar PDF ou Word"}
      </button>

      {conhecimento && (
        <button type="button" className="botao-perigo" onClick={aoRemover} disabled={carregando}>
          Remover documento
        </button>
      )}

      {/* role=status/alert: leitores de tela anunciam o resultado */}
      <p className={`menu-aviso${status === "erro" ? " erro" : ""}`} role={status === "erro" ? "alert" : "status"}>
        {aviso}
      </p>

      <p className="menu-texto menu-alerta">
        Não envie documentos com dados sensíveis (CPF, senhas, dados de
        clientes): o texto vai para um serviço de IA.
      </p>

      <details className="dica">
        <summary>Como preparar o arquivo</summary>
        <p>
          Qualquer texto funciona: horários, preços, endereço, formas de
          pagamento... O bot responde só com o que estiver no documento.
        </p>
        <p>
          Formatos: PDF com texto (não escaneado), Word (.docx) e .txt, com até
          4 MB e 50 mil caracteres. O servidor só extrai o texto e não guarda o
          arquivo.
        </p>
      </details>
    </section>
  );
}
