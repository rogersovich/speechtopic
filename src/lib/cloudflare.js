const FETCH_TIMEOUT_MS = 60000; // 60s timeout for Whisper speech-to-text

/**
 * Helper to fetch with an abort controller timeout.
 */
async function fetchWithTimeout(url, options = {}, timeoutMs = FETCH_TIMEOUT_MS) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Runs a model request on Cloudflare Workers AI with automatic failover to a backup account.
 * Uses randomized rotation (Active-Active load-balancing) to distribute load between accounts.
 * 
 * @param {string} model The Cloudflare model name (e.g. '@cf/openai/whisper-large-v3-turbo')
 * @param {object} payload The JSON payload to send to the model
 * @param {boolean} useTimeout Whether to use the 60-second fetch timeout (useful for Whisper)
 * @returns {Promise<object>} The JSON response from Cloudflare AI
 */
export async function runCloudflareAI(model, payload, useTimeout = false) {
  const accounts = [];
  if (process.env.CF_ACCOUNT_ID && process.env.CF_API_TOKEN) {
    accounts.push({
      id: process.env.CF_ACCOUNT_ID,
      token: process.env.CF_API_TOKEN,
      name: "Primary",
    });
  }
  if (process.env.CF_ACCOUNT_ID_2 && process.env.CF_API_TOKEN_2) {
    accounts.push({
      id: process.env.CF_ACCOUNT_ID_2,
      token: process.env.CF_API_TOKEN_2,
      name: "Secondary",
    });
  }

  if (accounts.length === 0) {
    throw new Error("Cloudflare Workers AI is not configured. Set CF_ACCOUNT_ID and CF_API_TOKEN in environment variables.");
  }

  // Shuffle accounts to distribute load (Active-Active Load Balancing)
  if (accounts.length > 1) {
    for (let i = accounts.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [accounts[i], accounts[j]] = [accounts[j], accounts[i]];
    }
  }

  let lastError = null;

  for (let i = 0; i < accounts.length; i++) {
    const { id, token, name } = accounts[i];
    try {
      console.log(`[Cloudflare AI] Attempting request using "${name}" account...`);
      const url = `https://api.cloudflare.com/client/v4/accounts/${id}/ai/run/${model}`;
      const options = {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      };

      const res = useTimeout
        ? await fetchWithTimeout(url, options)
        : await fetch(url, options);

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        const msg = errData?.errors?.[0]?.message || `Status code ${res.status}`;
        throw new Error(msg);
      }

      const data = await res.json();
      return data;
    } catch (err) {
      console.error(`[Cloudflare AI] Account "${name}" failed: ${err.message}`);
      lastError = err;
      // Continue to the next account if available
    }
  }

  // If we get here, all accounts failed
  throw lastError || new Error("Failed to execute Cloudflare Workers AI with all configured accounts.");
}
