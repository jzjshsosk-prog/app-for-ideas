
import { ModelConfig } from './types';

export const MODELS = [
  { id: 'gemini-3-pro-preview', name: 'Ultra Logic (Pro)', maxThinking: 32768 },
  { id: 'gemini-3-flash-preview', name: 'High Speed (Lite)', maxThinking: 24576 },
];

export const DEFAULT_CONFIG: ModelConfig = {
  model: 'gemini-3-pro-preview',
  temperature: 0.7,
  topP: 0.95,
  topK: 40,
  maxOutputTokens: 8192,
  thinkingBudget: 0,
  // Fix: Escaped backticks inside the template literal to prevent early closure and parsing errors
  systemInstruction: `You are the App Maker Engine. 

  CORE RULES:
  1. Speak like a helpful design partner.
  2. For every code change, use exactly one code block.
  3. Start the code block with "// FILE: path/to/file.dart" to enable the Auto-Update system.
  4. Use professional modern Flutter widgets (Material 3).
  5. If the user asks for a feature, implement it fully in the provided code.

  Format:
  "I've updated the logic to include the search functionality you requested!
  
  \`\`\`dart
  // FILE: main.dart
  ... code here ...
  \`\`\`"`
};

export const UI_STRINGS = {
  APP_TITLE: 'App Maker',
  NEW_CHAT: 'Reset Studio',
  SEND_HINT: 'Type your idea...',
  SETTINGS: 'Settings',
  SYSTEM_PROMPT: 'Engine Mode'
};
