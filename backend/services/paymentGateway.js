import {
  createSafepayCheckout,
  fetchSafepayTracker,
  isSafepayConfigured,
  isSafepayWebhookConfigured,
} from "./paymentProviders/safepay.js";

export function getPaymentGateway() {
  const provider = process.env.PAYMENT_PROVIDER || "safepay";
  if (provider !== "safepay") {
    const error = new Error(`Unsupported payment provider: ${provider}`);
    error.status = 503;
    throw error;
  }
  return {
    provider,
    configured: isSafepayConfigured(),
    webhookConfigured: isSafepayWebhookConfigured(),
    createCheckout: createSafepayCheckout,
    fetchTracker: fetchSafepayTracker,
  };
}
