// demo.js — dados da demonstração com a barbearia fictícia.
//
// O texto da barbearia fica no back-end (backend/app/documentos/barbearia.txt)
// e é usado quando nenhum documento foi importado. Aqui ficam só o nome que
// aparece na tela e as perguntas sugeridas.

export const NOME_EXEMPLO = "Barbearia Bigode Fino";

// As três primeiras têm resposta no documento. A última, de propósito, não
// tem: mostra que o bot diz "não encontrei" em vez de inventar.
export const PERGUNTAS_SUGERIDAS = [
  "Quanto custa o corte?",
  "Que horas vocês abrem?",
  "Aceita Pix?",
  "Vocês têm estacionamento?",
];

// Qual documento o bot está usando agora: o importado ou o exemplo
export function documentoEmUso(conhecimento) {
  if (conhecimento) {
    return { nome: conhecimento.nome, exemplo: false };
  }
  return { nome: NOME_EXEMPLO, exemplo: true };
}
