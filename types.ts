
export type Role = 'user' | 'model';

export interface Message {
  id: string;
  role: Role;
  content: string;
  timestamp: Date;
  isThinking?: boolean;
  suggestions?: string[]; // Interactive options for the user
}

export interface AppFile {
  id: string;
  name: string;
  content: string;
  language: string;
}

export interface ModelConfig {
  model: string;
  temperature: number;
  topP: number;
  topK: number;
  maxOutputTokens: number;
  thinkingBudget: number;
  systemInstruction: string;
}

export interface AppState {
  messages: Message[];
  files: AppFile[];
  activeFileId: string | null;
  config: ModelConfig;
  isSidebarOpen: boolean;
  isLoading: boolean;
}
