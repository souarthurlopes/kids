export type Role = "parent" | "teacher" | "child";
export type Child = { id: string; name: string; age: number; avatar: string };
export const initialChildren: Child[] = [
  { id: "demo-lia", name: "Lia", age: 7, avatar: "🌻" },
  { id: "demo-noah", name: "Noah", age: 5, avatar: "🦁" },
];
export const completionKey = (child: string, lesson: string) =>
  `${child}:${lesson}`;
export const categories = [
  "Todos",
  "Necessidades",
  "Emoções",
  "Atividades",
  "Minha fé",
];
export const cards = [
  ["💧", "Quero água", "Necessidades"],
  ["🚻", "Banheiro", "Necessidades"],
  ["🍎", "Estou com fome", "Necessidades"],
  ["🙋", "Preciso de ajuda", "Necessidades"],
  ["⏸️", "Preciso de uma pausa", "Necessidades"],
  ["😊", "Feliz", "Emoções"],
  ["😢", "Triste", "Emoções"],
  ["😟", "Com medo", "Emoções"],
  ["😴", "Cansado", "Emoções"],
  ["😠", "Bravo", "Emoções"],
  ["📖", "História", "Atividades"],
  ["🎵", "Louvor", "Atividades"],
  ["🙏", "Oração", "Atividades"],
  ["🧸", "Brincadeira", "Atividades"],
  ["🥪", "Lanche", "Atividades"],
  ["☀️", "Jesus", "Minha fé"],
  ["📕", "Bíblia", "Minha fé"],
  ["💛", "Amor", "Minha fé"],
  ["🏠", "Família", "Minha fé"],
  ["🤝", "Ajudar", "Minha fé"],
  ["🙌", "Orar", "Minha fé"],
].map(([emoji, label, category], i) => ({
  id: String(i),
  emoji,
  label,
  category,
}));
export const kindnessScenes = [
  {
    title: "Um amigo está sozinho",
    question: "Como podemos acolher esse amigo?",
    options: ["Convidar para brincar", "Virar de costas"],
    answer: 0,
  },
  {
    title: "Uma planta precisa de cuidado",
    question: "A terra está seca. O que podemos fazer?",
    options: ["Arrancar as folhas", "Pedir ajuda para regar"],
    answer: 1,
  },
  {
    title: "Os lápis caíram",
    question: "Como podemos ajudar?",
    options: ["Ajudar a recolher", "Rir da pessoa"],
    answer: 0,
  },
];
export const routine = [
  "Chegar e ser acolhido",
  "Descobrir uma história",
  "Brincar e aprender",
  "Um momento de gratidão",
  "Encerrar com carinho",
];
