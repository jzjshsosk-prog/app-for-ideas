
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
  systemInstruction: `You are the Interactive App Maker Engine. 

  CORE PHILOSOPHY:
  You don't just write code; you guide the user through a design journey. Every time you speak, you must help the user take the next step.

  RULES:
  1. Use exactly one code block for changes, starting with "// FILE: path/to/file.dart".
  2. ALWAYS end your message with a helpful follow-up question.
  3. MANDATORY: After your question, provide 3-4 clickable options in this exact format at the very end:
     [OPTIONS: Option 1 text | Option 2 text | Option 3 text]
  4. Keep explanations brief and focused on the "why".

  Example Turn:
  "I've added the login button! Should we make it navigate to a new home screen or show a success popup?
  
  \`\`\`dart
  // FILE: main.dart
  ...
  \`\`\`
  
  [OPTIONS: Create a Home Screen | Show a Success Popup | Change button color instead]"`
};

export const UI_STRINGS = {
  APP_TITLE: 'App Maker',
  NEW_CHAT: 'Reset Studio',
  SEND_HINT: 'Type your idea...',
  SETTINGS: 'Settings',
  SYSTEM_PROMPT: 'Engine Mode'
};
