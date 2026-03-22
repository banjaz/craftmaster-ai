import { Challenge } from '../types';

export const getDefaultChallenges = (): Challenge[] => [
  { id: 1, title: 'Forjar 1 plugin', progress: 0, total: 1, reward: 20, icon: 'pickaxe', completed: false, claimed: false },
  { id: 2, title: 'Enviar 5 mensagens', progress: 0, total: 5, reward: 10, icon: 'message-square', completed: false, claimed: false },
  { id: 3, title: 'Gerar 1 ícone', progress: 0, total: 1, reward: 15, icon: 'image', completed: false, claimed: false },
  { id: 4, title: 'Adicionar bStats', progress: 0, total: 1, reward: 10, icon: 'activity', completed: false, claimed: false },
  { id: 5, title: 'Gerar testes unitários', progress: 0, total: 1, reward: 15, icon: 'code', completed: false, claimed: false },
  { id: 6, title: 'Exportar 1 projeto', progress: 0, total: 1, reward: 10, icon: 'archive', completed: false, claimed: false },
];
