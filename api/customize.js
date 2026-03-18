export default async function handler(req, res) {
  // Only allow POST
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    return res.status(500).json({ error: 'API key not configured' });
  }

  try {
    const { basePrompt, role, audience, topic, tone } = req.body;

    if (!basePrompt) {
      return res.status(400).json({ error: 'basePrompt is required' });
    }

    const systemMsg = `You are a prompt customization assistant for The Generative Marketer newsletter. Your job is to take a base prompt template and customize it based on the user's context. Return ONLY the customized, ready-to-use prompt. Do not add explanations or meta-commentary. Keep the spirit and structure of the original prompt while making it specific to the user's context.`;

    const userMsg = `Here is the base prompt template:
"${basePrompt}"

Customize this prompt for:
- Role: ${role || 'not specified'}
- Target Audience: ${audience || 'not specified'}
- Topic/Product: ${topic || 'not specified'}
- Desired Tone: ${tone || 'not specified'}

Return only the customized prompt, ready to copy and paste into an AI chat.`;

    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01'
      },
      body: JSON.stringify({
        model: 'claude-sonnet-4-20250514',
        max_tokens: 1024,
        system: systemMsg,
        messages: [{ role: 'user', content: userMsg }]
      })
    });

    if (!response.ok) {
      const err = await response.json();
      return res.status(response.status).json({ error: err.error?.message || 'Anthropic API error' });
    }

    const data = await response.json();
    const output = data.content[0].text;

    return res.status(200).json({ result: output });
  } catch (err) {
    return res.status(500).json({ error: 'Server error: ' + err.message });
  }
}
