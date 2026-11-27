// utils/n8nService.js
// Sends newly saved MongoDB orders to the configured n8n webhook URL.

const Order = require('../models/Order');

/**
 * Trigger n8n webhook after an order is successfully saved to MongoDB.
 * Never throws or rolls back the saved order if n8n fails.
 */
async function sendOrderToN8n(savedOrder) {
  const webhookUrl = process.env.N8N_WEBHOOK_URL;

  if (!webhookUrl) {
    console.warn('⚠️ N8N_WEBHOOK_URL is not configured in environment. Skipping n8n webhook.');
    return { sent: false, reason: 'N8N_WEBHOOK_URL not configured' };
  }

  const payload = {
    order_id: String(savedOrder._id),
    customer_name: savedOrder.customerName,
    customer_phone: savedOrder.customerPhone || savedOrder.phone || '',
    customer_email: savedOrder.customerEmail || savedOrder.email || '',
    drawing_type: savedOrder.drawingType,
    amount: String(savedOrder.totalAmount ?? savedOrder.price ?? 0)
  };

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 8000);

  try {
    const response = await fetch(webhookUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(payload),
      signal: controller.signal
    });

    clearTimeout(timeout);

    if (!response.ok) {
      const errorText = await response.text().catch(() => '');
      throw new Error(`n8n responded with HTTP ${response.status}: ${errorText}`);
    }

    await Order.findByIdAndUpdate(savedOrder._id, {
      $set: {
        n8nWebhookSent: true,
        n8nWebhookSentAt: new Date(),
        n8nWebhookError: ''
      }
    }).catch(() => {});

    console.log('✅ n8n webhook triggered successfully for order:', savedOrder._id);
    return { sent: true };
  } catch (error) {
    clearTimeout(timeout);
    console.error('❌ n8n webhook failed (order remains saved):', error.message);

    await Order.findByIdAndUpdate(savedOrder._id, {
      $set: {
        n8nWebhookSent: false,
        n8nWebhookError: error.message
      }
    }).catch(() => {});

    return { sent: false, error: error.message };
  }
}

module.exports = { sendOrderToN8n };

