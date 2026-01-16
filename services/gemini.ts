
import { GoogleGenAI, GenerateContentResponse } from "@google/genai";
import { ModelConfig, Message } from "../types";

const MAX_RETRIES = 2;
const INITIAL_RETRY_DELAY = 1000;

export class GeminiService {
  private async delay(ms: number) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  async *streamChat(history: Message[], config: ModelConfig) {
    let retries = 0;

    while (retries <= MAX_RETRIES) {
      // Create a fresh instance for every attempt to catch new API keys
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      
      const contents = history.map(msg => ({
        role: msg.role === 'user' ? 'user' : 'model',
        parts: [{ text: msg.content }]
      }));

      const modelConfig: any = {
        systemInstruction: config.systemInstruction,
        temperature: config.temperature,
        topP: config.topP,
        topK: config.topK,
      };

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
          const text = (chunk as GenerateContentResponse).text;
          if (text) {
            yield text;
          }
        }
        // If we get here successfully, break the retry loop
        return;

      } catch (error: any) {
        console.error(`Gemini attempt ${retries + 1} failed:`, error);
        
        const errorMsg = error.message || "";
        const isQuotaError = errorMsg.includes("RESOURCE_EXHAUSTED") || errorMsg.includes("429") || errorMsg.includes("quota");

        if (isQuotaError && retries < MAX_RETRIES) {
          retries++;
          const waitTime = INITIAL_RETRY_DELAY * Math.pow(2, retries - 1);
          console.log(`Retrying after ${waitTime}ms due to quota...`);
          await this.delay(waitTime);
          continue;
        }

        // Specifically identify error types for the UI
        if (isQuotaError) {
          throw new Error("QUOTA_EXCEEDED");
        }
        
        if (errorMsg.includes("Requested entity was not found")) {
          throw new Error("API_KEY_EXPIRED");
        }
        
        throw error;
      }
    }
  }
}

export const geminiService = new GeminiService();
