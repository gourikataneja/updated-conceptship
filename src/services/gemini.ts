import { GoogleGenAI, Type, Modality } from "@google/genai";

const getAI = () => {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) throw new Error("GEMINI_API_KEY is missing");
  return new GoogleGenAI({ apiKey });
};

export const convertNotes = async (text: string, targetMode: 'meme' | 'story' | 'podcast' | '3d' | 'timetable', imageData?: string, mimeType?: string) => {
  const ai = getAI();
  
  const prompts = {
    meme: "Convert these study notes or image content into a series of funny, relatable memes for students. Output as a JSON array of objects with { topText, bottomText, description }.",
    story: "Rewrite these study notes or image content as a short, engaging fantasy story where the concepts are characters or magical laws. Output as Markdown.",
    podcast: "Create a 2-person podcast script (Joe and Jane) explaining these concepts in a casual, funny way based on the provided notes or image. Format it strictly as:\nJoe: [text]\nJane: [text]\nJoe: [text]...\nDo NOT include any other text, intros, or outros. ONLY the dialogue lines starting with Joe: or Jane:.",
    '3d': "Describe the concept in these notes or image as a 3D physical model. Explain the parts, how they interact, and the physics involved. Output as a structured description.",
    timetable: "Generate a personalized study timetable based on these notes. Include fixed learning paths, breaks, and routine building. Output as a JSON array of objects with { time, activity, duration, type: 'study'|'break'|'review' }."
  };

  const parts: any[] = [{ text: `${prompts[targetMode] || prompts.story}\n\nNotes/Content:\n${text || "(Content in attached image)"}` }];
  
  if (imageData && mimeType) {
    parts.push({
      inlineData: {
        data: imageData.split(',')[1],
        mimeType: mimeType
      }
    });
  }

  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: [{ parts }],
    config: {
      responseMimeType: targetMode === 'meme' ? "application/json" : "text/plain",
    }
  });

  return response.text;
};

export const generatePodcastAudio = async (script: string) => {
  const ai = getAI();
  
  // Clean the script to ensure it only contains Joe/Jane lines for TTS
  // Handle various formats the model might return
  const cleanedLines = script
    .split('\n')
    .map(line => line.trim())
    .filter(line => {
      const lower = line.toLowerCase();
      return lower.startsWith('joe:') || lower.startsWith('jane:') || 
             lower.startsWith('host 1:') || lower.startsWith('host 2:');
    })
    .map(line => {
      // Normalize to Joe/Jane for the TTS engine
      if (line.toLowerCase().startsWith('host 1:')) return line.replace(/host 1:/i, 'Joe:');
      if (line.toLowerCase().startsWith('host 2:')) return line.replace(/host 2:/i, 'Jane:');
      return line;
    });

  const cleanedScript = cleanedLines.join('\n');

  if (!cleanedScript) {
    console.warn("Podcast script cleaning resulted in empty string. Using raw script as fallback.");
  }

  const response = await ai.models.generateContent({
    model: "gemini-2.5-flash-preview-tts",
    contents: [{ parts: [{ text: `TTS the following conversation between Joe and Jane:\n${cleanedScript || script}` }] }],
    config: {
      responseModalities: [Modality.AUDIO],
      speechConfig: {
        multiSpeakerVoiceConfig: {
          speakerVoiceConfigs: [
            {
              speaker: 'Joe',
              voiceConfig: {
                prebuiltVoiceConfig: { voiceName: 'Charon' }
              }
            },
            {
              speaker: 'Jane',
              voiceConfig: {
                prebuiltVoiceConfig: { voiceName: 'Kore' }
              }
            }
          ]
        }
      }
    }
  });

  const base64Audio = response.candidates?.[0]?.content?.parts?.find(p => p.inlineData)?.inlineData?.data;
  return base64Audio;
};

export const generateWeeklyReport = async (stats: any) => {
  const ai = getAI();
  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: [{ parts: [{ text: `Generate a gamified weekly learning report based on these stats: ${JSON.stringify(stats)}. Include achievements, areas to improve, and a motivational 'Boss Battle' preview for next week.` }] }]
  });
  return response.text;
};
