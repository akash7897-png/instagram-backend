const CLAUDE_API_URL = 'https://api.anthropic.com/v1/messages';

export async function getClaudeReply(message) {
  const apiKey = process.env.CLAUDE_API_KEY;

  if (!apiKey) {
    throw new Error('CLAUDE_API_KEY is not configured');
  }
  if (typeof message !== 'string' || !message.trim()) {
    throw new Error('A non-empty message is required');
  }

  const response = await fetch(CLAUDE_API_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': apiKey,
      'anthropic-version': '2023-06-01'
    },
    body: JSON.stringify({
      model: process.env.CLAUDE_MODEL || 'claude-sonnet-4-20250514',
      max_tokens: 1024,
      messages: [{ role: 'user', content: message }]
    })
  });

  if (!response.ok) {
    const details = await response.text();
    throw new Error(`Claude API request failed (${response.status}): ${details}`);
  }

  const data = await response.json();
  const text = data.content?.find((block) => block.type === 'text')?.text;

  if (!text) {
    throw new Error('Claude API returned no text response');
  }

  return text;
}
