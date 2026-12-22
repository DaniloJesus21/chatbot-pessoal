// plural(1, "pergunta", "perguntas") -> "1 pergunta"
// plural(3, "pergunta", "perguntas") -> "3 perguntas"
export function plural(quantidade, singular, formaPlural) {
  return `${quantidade} ${quantidade === 1 ? singular : formaPlural}`;
}
