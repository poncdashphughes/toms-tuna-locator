// Shared network resilience helpers.

// Retry an async fn on failure with exponential backoff + jitter.
// Tuned to ride out brief upstream blips (e.g. an overloaded ERDDAP node
// returning intermittent 503s) without hammering it.
export async function withRetry(fn, { attempts = 3, baseDelay = 600 } = {}) {
  let lastErr;
  for (let i = 0; i < attempts; i++) {
    try {
      return await fn();
    } catch (err) {
      lastErr = err;
      if (i < attempts - 1) {
        const delay = baseDelay * 2 ** i + Math.random() * 300;
        await new Promise(r => setTimeout(r, delay));
      }
    }
  }
  throw lastErr;
}
