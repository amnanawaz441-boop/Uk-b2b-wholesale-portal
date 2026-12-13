import { WebhookConfig } from '../types/b2b';

export type WebhookEventType =
  | 'lead_application'
  | 'new_order'
  | 'billing_dispatch'
  | 'ceo_copilot'
  | 'rma_claim';

export interface WebhookDispatchResult {
  dispatched: boolean;
  url?: string;
  statusText: string;
}

const getUrlForEvent = (config: WebhookConfig, event: WebhookEventType): string => {
  switch (event) {
    case 'lead_application':
      return config.leadWebhookUrl;
    case 'new_order':
      return config.newOrderWebhookUrl;
    case 'billing_dispatch':
      return config.billingDispatchWebhookUrl;
    case 'ceo_copilot':
      return config.ceoCopilotWebhookUrl;
    case 'rma_claim':
      return config.rmaClaimWebhookUrl;
  }
};

/**
 * Dispatches an optional POST payload to an n8n / Make.com webhook URL if configured.
 * Fails gracefully in client-side simulation mode so workflows never block on CORS or offline URLs.
 */
export async function dispatchWebhook(
  config: WebhookConfig,
  event: WebhookEventType,
  payload: Record<string, unknown>
): Promise<WebhookDispatchResult> {
  const url = getUrlForEvent(config, event).trim();
  if (!url) {
    return {
      dispatched: false,
      statusText: 'Simulated locally (no external webhook URL configured)',
    };
  }

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        event,
        source: 'ApexUK-Wholesale-B2B',
        timestamp: new Date().toISOString(),
        payload,
      }),
      signal: controller.signal,
    });
    clearTimeout(timer);
    return {
      dispatched: true,
      url,
      statusText: response.ok
        ? `Delivered to webhook (HTTP ${response.status})`
        : `Webhook responded HTTP ${response.status}`,
    };
  } catch {
    return {
      dispatched: true,
      url,
      statusText: 'Webhook POST sent (CORS/network prevented reading response)',
    };
  }
}
