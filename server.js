import express from 'express';
import dotenv from 'dotenv';
import { pathToFileURL } from 'node:url';
import { getClaudeReply } from './services/claude.js';
import { sendInstagramMessage } from './services/instagram.js';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;
const VERIFY_TOKEN = process.env.VERIFY_TOKEN || 'my_custom_secure_verify_token_123';

app.use(express.json());

// Health check endpoint
app.get('/', (req, res) => {
  res.send('Instagram Claude Webhook Server is running!');
});

/**
 * Webhook Verification Endpoint (GET)
 * Required by Meta Graph API during initial webhook setup.
 */
app.get('/webhook', (req, res) => {
  const mode = req.query['hub.mode'];
  const token = req.query['hub.verify_token'];
  const challenge = req.query['hub.challenge'];

  if (mode && token) {
    if (mode === 'subscribe' && token === VERIFY_TOKEN) {
      console.log('WEBHOOK_VERIFIED');
      return res.status(200).send(challenge);
    } else {
      console.warn('Webhook verification failed. Token mismatch.');
      return res.sendStatus(403);
    }
  }

  res.sendStatus(400);
});

/**
 * Webhook Event Handler Endpoint (POST)
 * Receives incoming messages and messaging events from Instagram.
 */
app.post('/webhook', async (req, res) => {
  const body = req.body || {};

  // Check if this event is from an Instagram page subscription
  if (body.object === 'instagram' || body.object === 'page') {
    // Send 200 OK to Meta immediately so they don't retry the request
    res.status(200).send('EVENT_RECEIVED');

    // Process entries asynchronously
    for (const entry of body.entry || []) {
      // Handle messaging events
      const webhookEvents = entry.messaging || entry.changes;
      if (!webhookEvents) continue;

      for (const event of webhookEvents) {
        const senderId = event.sender?.id;
        const message = event.message;

        // Ensure it's a direct text message from user and not an echo from our bot
        if (senderId && message && message.text && !message.is_echo) {
          const userText = message.text;
          console.log(`Received message from ${senderId}: "${userText}"`);

          try {
            // Forward message to Claude API
            const replyText = await getClaudeReply(userText);
            console.log(`Generated reply from Claude: "${replyText}"`);

            // Send reply back to Instagram
            await sendInstagramMessage(senderId, replyText);
          } catch (error) {
            console.error(`Failed to process message for ${senderId}:`, error.message);
          }
        }
      }
    }
  } else {
    // Event not recognized
    res.sendStatus(404);
  }
});

export default app;

const isMainModule =
  process.argv[1] &&
  pathToFileURL(process.argv[1]).href === import.meta.url;

if (isMainModule) {
  app.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);
    console.log(`Webhook URL path: /webhook`);
  });
}
