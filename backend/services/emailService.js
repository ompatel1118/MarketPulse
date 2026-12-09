const sendPasswordResetEmail = async ({ email, resetUrl }) => {
  const apiKey = process.env.EMAIL_API_KEY;
  const from = process.env.EMAIL_FROM;
  const endpoint = process.env.EMAIL_API_URL || 'https://api.resend.com/emails';
  if (!apiKey || !from) return { sent: false, reason: 'not_configured' };

  let response;
  try {
    response = await fetch(endpoint, {
      method: 'POST',
      headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from,
        to: [email],
        subject: 'Reset your MarketPulse password',
        html: `<p>Use this link to reset your password. It expires in one hour.</p><p><a href="${resetUrl}">Reset password</a></p>`
      }),
      signal: AbortSignal.timeout(8_000)
    });
  } catch (error) {
    if (error?.name === 'TimeoutError' || error?.name === 'AbortError') {
      return { sent: false, reason: 'provider_timeout' };
    }
    return { sent: false, reason: 'provider_unavailable' };
  }
  if (!response.ok) {
    console.error(`Password reset email provider returned HTTP ${response.status}`);
    return { sent: false, reason: 'provider_error' };
  }
  return { sent: true };
};

module.exports = { sendPasswordResetEmail };
