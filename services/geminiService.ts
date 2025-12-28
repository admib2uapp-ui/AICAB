import { GoogleGenAI, GenerateContentResponse } from "@google/genai";
import { GenerationModel } from "../types";
import { SYSTEM_INSTRUCTION } from "../constants";

// Helper to safely access env vars in browser without build step replacement
const getEnv = (key: string) => {
  return (window as any).process?.env?.[key];
};

// Helper to get AI instance
const getAI = (apiKey: string | undefined = getEnv('API_KEY')) => {
  if (!apiKey) throw new Error("API Key is missing.");
  return new GoogleGenAI({ apiKey });
};

// 1. Text/Vision Chat (Handles both Lite, Pro Reasoning, and Vision)
export const sendMessageToGemini = async (
  prompt: string,
  imagePart: { mimeType: string; data: string } | null,
  modelType: 'fast' | 'reasoning' | 'search',
  history: any[] = []
): Promise<{ text: string; grounding?: any[] }> => {
  const ai = getAI();
  
  let modelName = GenerationModel.REASONING_PRO;
  let config: any = {
    systemInstruction: SYSTEM_INSTRUCTION,
  };

  // Configure based on selected mode
  if (modelType === 'fast') {
    modelName = GenerationModel.FAST_LITE;
  } else if (modelType === 'search') {
    modelName = GenerationModel.SEARCH_FLASH;
    config.tools = [{ googleSearch: {} }];
  } else if (modelType === 'reasoning') {
    modelName = GenerationModel.REASONING_PRO;
    // Enable Thinking for complex engineering tasks
    config.thinkingConfig = { thinkingBudget: 32768 }; 
  }

  // Construct content
  const contentParts: any[] = [];
  if (imagePart) {
    contentParts.push({
      inlineData: {
        mimeType: imagePart.mimeType,
        data: imagePart.data,
      },
    });
  }
  contentParts.push({ text: prompt });

  try {
    const model = ai.models;
    const response: GenerateContentResponse = await model.generateContent({
      model: modelName,
      contents: contentParts,
      config: config
    });

    let groundingChunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks;

    return { 
      text: response.text || "I processed that but couldn't generate a text response.",
      grounding: groundingChunks
    };

  } catch (error) {
    console.error("Gemini API Error:", error);
    throw error;
  }
};

// 2. Image Generation (Pro)
export const generateConceptImage = async (prompt: string, size: '1K' | '2K' | '4K') => {
  const ai = getAI();
  try {
    const response = await ai.models.generateContent({
      model: GenerationModel.IMAGE_GEN_PRO,
      contents: { parts: [{ text: prompt }] },
      config: {
        imageConfig: {
          aspectRatio: "16:9",
          imageSize: size
        }
      }
    });

    for (const part of response.candidates?.[0]?.content?.parts || []) {
      if (part.inlineData) {
        return `data:image/png;base64,${part.inlineData.data}`;
      }
    }
    throw new Error("No image generated.");
  } catch (error) {
    console.error("Image Gen Error:", error);
    throw error;
  }
};

// 3. Image Editing (Flash Image - Nano Banana)
export const editCabinetImage = async (imageBase64: string, prompt: string) => {
  const ai = getAI();
  try {
    const response = await ai.models.generateContent({
      model: GenerationModel.IMAGE_EDIT_FLASH,
      contents: {
        parts: [
          {
            inlineData: {
              data: imageBase64,
              mimeType: 'image/png', 
            },
          },
          { text: prompt },
        ],
      },
    });

    for (const part of response.candidates?.[0]?.content?.parts || []) {
      if (part.inlineData) {
        return `data:image/png;base64,${part.inlineData.data}`;
      }
    }
    throw new Error("No edited image returned.");
  } catch (error) {
    console.error("Image Edit Error:", error);
    throw error;
  }
};

// 4. Video Generation (Veo)
export const generateWalkthroughVideo = async (prompt: string, aspectRatio: '16:9' | '9:16') => {
  if (typeof window !== 'undefined' && (window as any).aistudio) {
     const hasKey = await (window as any).aistudio.hasSelectedApiKey();
     if (!hasKey) {
       await (window as any).aistudio.openSelectKey();
     }
  }

  // Create NEW instance to pick up the selected key
  const ai = new GoogleGenAI({ apiKey: getEnv('API_KEY') });

  try {
    let operation = await ai.models.generateVideos({
      model: GenerationModel.VIDEO_VEO,
      prompt: prompt,
      config: {
        numberOfVideos: 1,
        resolution: '720p',
        aspectRatio: aspectRatio
      }
    });

    while (!operation.done) {
      await new Promise(resolve => setTimeout(resolve, 5000));
      operation = await ai.operations.getVideosOperation({ operation: operation });
    }

    const videoUri = operation.response?.generatedVideos?.[0]?.video?.uri;
    if (!videoUri) throw new Error("Video URI not found.");

    // Fetch the actual bytes using the API key
    const response = await fetch(`${videoUri}&key=${getEnv('API_KEY')}`);
    const blob = await response.blob();
    return URL.createObjectURL(blob);

  } catch (error) {
    console.error("Veo Error:", error);
    throw error;
  }
};