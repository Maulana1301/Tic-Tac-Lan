import { GoogleGenAI, Type, Schema } from "@google/genai";
import { BoardState, Difficulty, AIMoveResponse } from "../types";

const apiKey = process.env.API_KEY || '';
const ai = new GoogleGenAI({ apiKey });

export const getGeminiMove = async (
  board: BoardState, 
  difficulty: Difficulty,
  player: 'X' | 'O'
): Promise<AIMoveResponse> => {
  
  if (!apiKey) {
    console.warn("No API Key found");
    // Fallback random move if no key
    const emptyIndices = board.map((val, idx) => val === null ? idx : null).filter(val => val !== null) as number[];
    const randomMove = emptyIndices[Math.floor(Math.random() * emptyIndices.length)];
    return { index: randomMove, commentary: "Mode Offline: Gerakan acak." };
  }

  const modelId = "gemini-3-flash-preview"; 
  
  // Convert board to readable string
  const boardVisual = board.map((c, i) => (c ? c : i)).join(' | ');

  const systemInstruction = `
    Anda adalah grandmaster Tic-Tac-Toe. 
    Anda bermain sebagai '${player}'.
    Lawan Anda bermain sebagai '${player === 'X' ? 'O' : 'X'}'.
    Tingkat kesulitan saat ini: ${difficulty}.
    
    Tugas Anda:
    1. Analisis papan saat ini.
    2. Tentukan langkah terbaik (indeks 0-8) berdasarkan tingkat kesulitan.
       - Jika 'Mudah': Buat kesalahan sesekali.
       - Jika 'Sulit': Bermain optimal, tapi mungkin lewatkan jebakan yang sangat dalam.
       - Jika 'Mustahil': Jangan pernah kalah. Selalu cari langkah optimal (minimax style).
    3. Berikan komentar singkat, lucu, atau tajam dalam Bahasa Indonesia tentang langkah Anda atau langkah lawan.
       - Contoh: "Hati-hati, pojok itu berbahaya!" atau "Kesempatan bagus!" atau "Saya melihat strategimu."
    
    Papan saat ini direpresentasikan sebagai array 9 elemen (0-8).
    Indeks yang kosong adalah null.
  `;

  const responseSchema: Schema = {
    type: Type.OBJECT,
    properties: {
      index: {
        type: Type.INTEGER,
        description: "The index (0-8) where you want to place your mark.",
      },
      commentary: {
        type: Type.STRING,
        description: "A short commentary in Indonesian about the move.",
      },
    },
    required: ["index", "commentary"],
  };

  try {
    const response = await ai.models.generateContent({
      model: modelId,
      contents: `Papan saat ini: ${JSON.stringify(board)}. Giliran Anda (${player}). Indeks yang tersedia: ${JSON.stringify(board.map((v, i) => v === null ? i : null).filter(v => v !== null))}`,
      config: {
        systemInstruction,
        responseMimeType: "application/json",
        responseSchema,
        temperature: difficulty === Difficulty.EASY ? 0.9 : 0.2, // Higher temp for easy to induce mistakes
      },
    });

    if (response.text) {
      return JSON.parse(response.text) as AIMoveResponse;
    }
    throw new Error("No response text");
  } catch (error) {
    console.error("Gemini API Error:", error);
    // Fallback to random legal move
    const emptyIndices = board.map((val, idx) => val === null ? idx : null).filter(val => val !== null) as number[];
    const fallbackMove = emptyIndices[Math.floor(Math.random() * emptyIndices.length)];
    return { 
      index: fallbackMove, 
      commentary: "Maaf, koneksi otak saya terputus sebentar. Ini langkah darurat!" 
    };
  }
};