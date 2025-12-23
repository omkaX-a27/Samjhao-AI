
import { GoogleGenAI, Type, GenerateContentResponse } from "@google/genai";
import { DocumentState, SimplificationLevel } from "../types";

const getAIClient = () => {
  return new GoogleGenAI({ apiKey: process.env.API_KEY || '' });
};

export const simplifyDocument = async (
  doc: DocumentState,
  level: SimplificationLevel
): Promise<string> => {
  const ai = getAIClient();
  
  const systemInstruction = `You are "Samjhao AI", a world-class expert at simplifying complex information. 
  Your goal is to explain the provided document to a ${level}. 
  Focus on clarity, removing jargon (or explaining it), and making it actionable.
  Format your response using Markdown with clear headers for Summary, Key Takeaways, and Vocabulary.`;

  const parts: any[] = [{ text: `Please explain this document for a ${level}.` }];

  if (doc.mimeType.startsWith('image/')) {
    parts.push({
      inlineData: {
        data: doc.content.split(',')[1] || doc.content,
        mimeType: doc.mimeType
      }
    });
  } else {
    parts.push({ text: doc.content });
  }

  const response = await ai.models.generateContent({
    model: 'gemini-3-flash-preview',
    contents: { parts },
    config: {
      systemInstruction,
      temperature: 0.7,
    },
  });

  return response.text || "Failed to generate explanation.";
};

export const chatWithDocument = async (
  doc: DocumentState,
  history: { role: 'user' | 'model'; parts: { text: string }[] }[],
  userMessage: string
) => {
  const ai = getAIClient();
  
  const chat = ai.chats.create({
    model: 'gemini-3-flash-preview',
    config: {
      systemInstruction: `You are Samjhao AI, helping the user understand this document: "${doc.name}". 
      Base all your answers on the provided document. If the information isn't there, say so politely.
      Keep answers concise and clear.`,
    }
  });

  // We need to inject the document context into the first message if it's a new chat, 
  // or handle it via content parts. For simplicity in this demo, we use a single generateContent 
  // if we want to include the file context effectively with every turn or use a specialized chat flow.
  
  const docPart = doc.mimeType.startsWith('image/') 
    ? { inlineData: { data: doc.content.split(',')[1], mimeType: doc.mimeType } }
    : { text: `Document Content: ${doc.content}` };

  const response = await ai.models.generateContent({
    model: 'gemini-3-flash-preview',
    contents: [
      ...history,
      { role: 'user', parts: [docPart, { text: userMessage }] }
    ]
  });

  return response.text;
};
