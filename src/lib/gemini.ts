export const getGeminiResponse = async (prompt: string, history: { role: string; content: string }[] = []): Promise<string> => {
  const res = await fetch('/api/chat', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ prompt, history }),
  });
  if (!res.ok) throw new Error('AI request failed');
  const json = await res.json();
  if (!json.success) throw new Error(json.error ?? 'AI request failed');
  return json.text ?? 'I could not process that request.';
};

export const getSmartInsights = async (noiseData: unknown): Promise<{ title: string; desc: string; type: string }[]> => {
  const res = await fetch('/api/insights', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ noiseData }),
  });
  if (!res.ok) return [];
  const json = await res.json();
  if (!json.success) return [];
  return json.insights ?? [];
};
