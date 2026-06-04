import { GoogleGenAI } from "@google/genai";

export async function generateCrownImage() {
  let apiKey = "";
  try {
    if (typeof process !== "undefined" && process.env) {
      apiKey = process.env.GEMINI_API_KEY || "";
    }
  } catch (e) {
    // Ignore in browser
  }

  if (!apiKey) return null;

  const ai = new GoogleGenAI({ apiKey });
  const response = await ai.models.generateContent({
    model: 'gemini-2.5-flash-image',
    contents: {
      parts: [
        {
          text: 'A majestic golden crown logo, elegant, minimalist, high-end, luxury brand style, symmetrical, gold foil texture, isolated on a transparent-looking clean white background, 4k resolution, vector style.',
        },
      ],
    },
    config: {
      imageConfig: {
        aspectRatio: "1:1"
      }
    },
  });

  for (const part of response.candidates[0].content.parts) {
    if (part.inlineData) {
      return `data:image/png;base64,${part.inlineData.data}`;
    }
  }
  return null;
}
