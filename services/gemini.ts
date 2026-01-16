
import { GoogleGenAI, GenerateContentResponse } from "@google/genai";
import { ModelConfig, Message } from "../types";

export class GeminiService {
  async *streamChat(history: Message[], config: ModelConfig) {
    // Fix: Use process.env.API_KEY directly as required by coding guidelines
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    
    // Map our history to the format expected by Gemini API
    const contents = history.map(msg => ({
      role: msg.role === 'user' ? 'user' : 'model',
      parts: [{ text: msg.content }]
    }));

    // Fix: Renamed to modelConfig to better reflect its purpose and avoid any collision with deprecated types
    const modelConfig: any = {
      systemInstruction: config.systemInstruction,
      temperature: config.temperature,
      topP: config.topP,
      topK: config.topK,
    };

    // Only set maxOutputTokens if thinkingBudget is used, and ensure it's larger than thinkingBudget
    if (config.thinkingBudget > 0) {
      modelConfig.thinkingConfig = { thinkingBudget: config.thinkingBudget };
      modelConfig.maxOutputTokens = Math.max(config.maxOutputTokens, config.thinkingBudget + 2048);
    }

    try {
      const response = await ai.models.generateContentStream({
        model: config.model,
        contents: contents,
        config: modelConfig,
      });

      for await (const chunk of response) {
        // Fix: Ensure we access the .text property directly as per guidelines
        const text = (chunk as GenerateContentResponse).text;
        if (text) {
          yield text;
        }
      }
    } catch (error: any) {
      console.error("Gemini stream error detail:", error);
      
      // Handle the specific "entity not found" error by prompting for key re-selection
      if (error.message?.includes("Requested entity was not found")) {
        throw new Error("API_KEY_EXPIRED");
      }
      
      throw error;
    }
  }
}

export const geminiService = new GeminiService();
