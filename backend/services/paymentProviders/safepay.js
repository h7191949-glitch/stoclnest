import safepayFactory from "@sfpy/node-core";
import { Prisma } from "../../src/generated/prisma/client.ts";

const environments = {
  sandbox: "https://sandbox.api.getsafepay.com",
  production: "https://api.getsafepay.com",
};

function configuration() {
  const environment = process.env.SAFEPAY_ENVIRONMENT || "sandbox";
  if (!Object.prototype.hasOwnProperty.call(environments, environment)) {
    const error = new Error("SAFEPAY_ENVIRONMENT must be sandbox or production");
    error.status = 503;
    throw error;
  }
  if (!process.env.SAFEPAY_SECRET_KEY || !process.env.SAFEPAY_PUBLIC_KEY) {
    const error = new Error("Safepay online payments are not configured");
    error.status = 503;
    throw error;
  }
  return {
    environment,
    client: safepayFactory(process.env.SAFEPAY_SECRET_KEY, {
      authType: "secret",
      host: environments[environment],
    }),
  };
}

export function isSafepayConfigured() {
  return Boolean(process.env.SAFEPAY_SECRET_KEY && process.env.SAFEPAY_PUBLIC_KEY);
}

export function isSafepayWebhookConfigured() {
  return Boolean(process.env.SAFEPAY_WEBHOOK_SECRET);
}

export async function createSafepayCheckout({ transaction, orderIds, amount }) {
  const { environment, client } = configuration();
  const session = await client.payments.session.setup({
    merchant_api_key: process.env.SAFEPAY_PUBLIC_KEY,
    intent: "CYBERSOURCE",
    mode: "payment",
    entry_mode: "raw",
    currency: "PKR",
    amount: Number(new Prisma.Decimal(amount).mul(100).toFixed(0)),
    metadata: {
      payment_transaction_id: transaction.id,
      order_ids: orderIds.join(","),
    },
    include_fees: false,
  });
  if (session?.status?.errors?.length || !session?.data?.tracker?.token) {
    throw new Error("Safepay did not create a payment session");
  }

  const passport = await client.client.passport.create();
  if (passport?.status?.errors?.length || typeof passport?.data !== "string") {
    throw new Error("Safepay did not create a checkout token");
  }

  const frontendUrl = process.env.FRONTEND_URL || "http://localhost:5173";
  const checkoutUrl = client.checkout.createCheckoutUrl({
    env: environment,
    tbt: passport.data,
    tracker: session.data.tracker.token,
    source: "hosted",
    order_id: transaction.id,
    redirect_url: `${frontendUrl}/buyer/payments?transaction=${encodeURIComponent(transaction.id)}`,
    cancel_url: `${frontendUrl}/buyer/payments?transaction=${encodeURIComponent(transaction.id)}&return=cancelled`,
  });
  if (typeof checkoutUrl !== "string" || !checkoutUrl.startsWith(environments[environment])) {
    throw new Error("Safepay returned an invalid checkout URL");
  }
  return { providerReference: session.data.tracker.token, checkoutUrl };
}

export async function fetchSafepayTracker(trackerToken) {
  const { client } = configuration();
  return client.reporter.payments.fetch(trackerToken);
}
