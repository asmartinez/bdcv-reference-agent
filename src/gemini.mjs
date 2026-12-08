import {CompletionError} from './agent.mjs';

export async function generateWithGemini({instruction, schema, payload}) {
  const key = process.env.GEMINI_API_KEY;
  if (!key) throw new Error('GEMINI_API_KEY is not configured.');
  const model = process.env.GEMINI_MODEL || 'gemini-2.5-flash';
  if (!/^[a-z0-9.-]+$/i.test(model)) throw new Error('Invalid GEMINI_MODEL.');
  const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
    method: 'POST',
    headers: {'Content-Type': 'application/json', 'x-goog-api-key': key},
    body: JSON.stringify({
      systemInstruction: {parts: [{text: instruction}]},
      contents: [{role: 'user', parts: [{text: payload}]}],
      generationConfig: {temperature: 0.25, maxOutputTokens: 3000,
        responseMimeType: 'application/json', responseSchema: schema}
    }),
    signal: AbortSignal.timeout(30000)
  });
  if (!response.ok) throw new Error(`Gemini request failed (HTTP ${response.status}).`);
  const data = await response.json();
  const candidate = data.candidates?.[0];
  if (candidate?.finishReason === 'MAX_TOKENS') throw new CompletionError('Gemini output was truncated.');
  if (candidate?.finishReason !== 'STOP') throw new Error('Gemini did not complete its response.');
  const text = candidate.content?.parts?.filter(p => !p.thought).map(p => p.text || '').join('');
  if (!text) throw new CompletionError('Gemini output was empty.');
  return text;
}
