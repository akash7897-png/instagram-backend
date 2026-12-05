const GRAPH_API_VERSION = 'v21.0';

export async function sendInstagramMessage(recipientId, text) {
  const accessToken =
    process.env.INSTAGRAM_ACCESS_TOKEN ||
    process.env.PAGE_ACCESS_TOKEN;

  if (!accessToken) {
    throw new Error('INSTAGRAM_ACCESS_TOKEN or PAGE_ACCESS_TOKEN is not configured');
  }
  if (!recipientId) {
    throw new Error('An Instagram recipient ID is required');
  }
  if (typeof text !== 'string' || !text.trim()) {
    throw new Error('An Instagram message text is required');
  }

  const response = await fetch(
    `https://graph.facebook.com/${GRAPH_API_VERSION}/me/messages?access_token=${encodeURIComponent(accessToken)}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        recipient: { id: recipientId },
        message: { text }
      })
    }
  );

  if (!response.ok) {
    const details = await response.text();
    throw new Error(`Instagram API request failed (${response.status}): ${details}`);
  }

  return response.json();
}
