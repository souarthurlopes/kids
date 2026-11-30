export type Role = "parent" | "teacher" | "child";
export type Child = { id: string; name: string; age: number; avatar: string };
export const initialChildren: Child[] = [
  { id: "demo-lia", name: "Lia", age: 7, avatar: "🌻" },
  { id: "demo-noah", name: "Noah", age: 5, avatar: "🦁" },
];
export const completionKey = (child: string, lesson: string) =>
  `${child}:${lesson}`;
export const lessons = [
  {
    id: "creation",
    scripture: { bookId: "GEN", chapter: 1 },
    title: "Um mundo feito com amor",
    reference: "Gênesis 1",
    emoji: "🌍",
    color: "#E8F7FD",
    story:
      "Deus criou a luz, os mares, as plantas e os animais. Criou também as pessoas, cada uma especial. Ele viu que tudo era muito bom. Podemos cuidar da criação com carinho todos os dias.",
    question: "Como podemos cuidar da criação?",
    options: ["Cuidar das plantas", "Deixar lixo no chão"],
    answer: 0,
    activity: "Cuide de uma plantinha com alguém da sua família.",
  },
  {
    id: "samaritan",
    scripture: { bookId: "LUK", chapter: 10, verseStart: 25, verseEnd: 37 },
    title: "O amor está nas pequenas atitudes",
    reference: "Lucas 10:25–37",
    emoji: "🤝",
    color: "#FFF5D9",
    story:
      "Um homem estava machucado no caminho. Um samaritano parou para ajudá-lo, cuidou de suas feridas e encontrou um lugar seguro para ele descansar. Jesus ensina que podemos amar nosso próximo ajudando com carinho.",
    question: "Quem foi um bom próximo?",
    options: ["Quem ignorou o homem", "Quem ajudou com carinho"],
    answer: 1,
    activity: "Escolha uma pequena atitude de ajuda para fazer em casa.",
  },
  {
    id: "shepherd",
    scripture: { bookId: "LUK", chapter: 15, verseStart: 3, verseEnd: 7 },
    title: "Você é muito especial",
    reference: "Lucas 15:3–7",
    emoji: "🐑",
    color: "#F3EAF7",
    story:
      "Um pastor percebeu que uma ovelha estava longe. Ele foi procurá-la e a trouxe de volta com alegria. Jesus contou essa história para mostrar que cada pessoa importa e merece cuidado.",
    question: "O que a história ensina?",
    options: ["Cada pessoa é importante", "Precisamos competir"],
    answer: 0,
    activity: "Conte a alguém uma coisa que você gosta nessa pessoa.",
  },
];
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
