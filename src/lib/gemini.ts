import { GoogleGenerativeAI } from '@google/generative-ai';
import { getGeminiApiKey } from './settings';

function createModel(apiKey: string, modelName: string) {
  const genAI = new GoogleGenerativeAI(apiKey);
  return genAI.getGenerativeModel({ model: modelName });
}

export async function generateWithGemini(
  prompt: string,
  files?: { mimeType: string; data: string }[],
  modelName = 'gemini-2.0-flash'
) {
  const apiKey = await getGeminiApiKey();
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not set');
  }
  const model = createModel(apiKey, modelName);

  const parts: (string | { inlineData: { mimeType: string; data: string } })[] = files
    ? files.map((file) => ({ inlineData: file }))
    : [];

  parts.unshift(prompt);

  const result = await model.generateContent(parts);
  const response = await result.response;
  return response.text();
}
