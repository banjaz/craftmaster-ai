export interface UserProfile {
  uid: string;
  email: string;
  displayName: string;
  photoURL: string;
  createdAt: string;
  role: string;
  mana: number;
  xp: number;
  isPro: boolean;
  challenges?: Challenge[];
  lastChallengeReset?: string;
  manaConsumption?: Record<string, number>;
}

export interface PluginProject {
  id: string;
  userId: string;
  name: string;
  version: string;
  minecraftVersion: string;
  buildSystem: 'Maven' | 'Gradle';
  briefing: string;
  status: 'planning' | 'development' | 'testing' | 'completed';
  files: Record<string, string>;
  createdAt: string;
  updatedAt: string;
}

export interface ChatMessage {
  id?: string;
  projectId?: string;
  userId: string;
  role: 'user' | 'model';
  content: string;
  timestamp: string;
  manaCost?: number;
}

export interface Challenge {
  id: number;
  title: string;
  progress: number;
  total: number;
  reward: number;
  icon: string;
  completed: boolean;
  claimed: boolean;
}
