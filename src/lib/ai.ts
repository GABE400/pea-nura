import { createGroq } from '@ai-sdk/groq';

export const groq = createGroq({
  // Setting the API key from environment variables
  // In Expo, EXPO_PUBLIC_ prefix is needed for client-side access
  apiKey: process.env.EXPO_PUBLIC_GROQ_API_KEY || process.env.GROQ_API_KEY,
});

// Default model to use
export const defaultModel = groq('llama-3.3-70b-versatile');

export async function transcribeAudio(fileUri: string) {
  const apiKey = process.env.EXPO_PUBLIC_GROQ_API_KEY || process.env.GROQ_API_KEY;
  
  const formData = new FormData();
  // @ts-ignore
  formData.append('file', {
    uri: fileUri,
    type: 'audio/m4a',
    name: 'audio.m4a',
  });
  formData.append('model', 'whisper-large-v3');

  const response = await fetch('https://api.groq.com/openai/v1/audio/transcriptions', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${apiKey}`,
    },
    body: formData,
  });

  const data = await response.json();
  return data.text;
}
