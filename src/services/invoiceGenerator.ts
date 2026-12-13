import { Order } from '../types/b2b';

export function formatGBP(amount: number): string {
  return new Intl.NumberFormat('en-GB', {
    style: 'currency',
    currency: 'GBP',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
}

/**
 * Builds a clean, printable UK 20% VAT Invoice HTML document containing assigned IMEI/Serial numbers,
 * warranty terms, and Net-30/60 or COD/Advance settlement terms.
 */
export function buildUkVatInvoiceHtml(order: Order): string {
  const invoiceNo = order.invoiceNumber || `INV-${order.orderNumber}`;
  const issuedDate = new Date(order.processedAt || order.createdAt).toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });

  const rowsHtml = order.items
    .map(
      (item) => `
      <tr>
        <td style="padding:10px;border-bottom:1px solid #e2e8f0;">
          <strong>${item.productName}</strong><br/>
          <span style="color:#64748b;font-size:12px;">SKU: ${item.sku} | ${item.tierLabel}${
        item.clearanceDiscountApplied ? ' + 10% Clearance' : ''
      } | Warranty: ${item.warrantyMonths} Months</span>
          ${
            item.assignedImeis.length > 0
              ? `<div style="margin-top:6px;font-family:monospace;font-size:11px;color:#0f172a;background:#f1f5f9;padding:6px;border-radius:4px;">IMEI / Serials: ${item.assignedImeis.join(', ')}</div>`
              : ''
          }
        </td>
        <td style="padding:10px;border-bottom:1px solid #e2e8f0;text-align:center;">${item.quantity}</td>
        <td style="padding:10px;border-bottom:1px solid #e2e8f0;text-align:right;">${formatGBP(item.unitPrice)}</td>
        <td style="padding:10px;border-bottom:1px solid #e2e8f0;text-align:right;font-weight:600;">${formatGBP(
          item.unitPrice * item.quantity
        )}</td>
      </tr>`
    )
    .join('');

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>UK VAT Invoice ${invoiceNo}</title>
</head>
<body style="font-family:Inter,Arial,sans-serif;color:#0f172a;margin:32px;background:#ffffff;">
  <div style="display:flex;justify-content:space-between;align-items:flex-start;border-bottom:2px solid #0284c7;padding-bottom:16px;">
    <div>
      <h1 style="margin:0;color:#0284c7;font-size:24px;">ApexUK Electronics Wholesale Ltd</h1>
      <p style="margin:4px 0;font-size:13px;color:#475569;">Unit 14, Heathrow Logistics Park, London TW6 2QD, United Kingdom</p>
      <p style="margin:2px 0;font-size:13px;color:#475569;">UK VAT Reg: GB992847102 | Company No: 12849201</p>
    </div>
    <div style="text-align:right;">
      <h2 style="margin:0;font-size:20px;">UK TAX / VAT INVOICE</h2>
      <p style="margin:4px 0;font-size:13px;"><strong>Invoice No:</strong> ${invoiceNo}</p>
      <p style="margin:2px 0;font-size:13px;"><strong>Order Ref:</strong> ${order.orderNumber}</p>
      <p style="margin:2px 0;font-size:13px;"><strong>Date:</strong> ${issuedDate}</p>
      <p style="margin:2px 0;font-size:13px;"><strong>Payment Terms:</strong> ${order.paymentMode}</p>
    </div>
  </div>

  <div style="margin:20px 0;padding:14px;background:#f8fafc;border:1px solid #e2e8f0;border-radius:8px;">
    <div style="font-size:12px;text-transform:uppercase;color:#64748b;font-weight:700;">Bill To (Verified UK B2B Trade Buyer)</div>
    <div style="font-size:16px;font-weight:700;margin-top:4px;">${order.buyerName}</div>
    <div style="font-size:13px;color:#334155;margin-top:2px;">UK VAT Number: ${order.buyerVat} | Email: ${order.buyerEmail}</div>
  </div>

  <table style="width:100%;border-collapse:collapse;font-size:14px;">
    <thead>
      <tr style="background:#0f172a;color:#ffffff;">
        <th style="padding:10px;text-align:left;">Item &amp; Serial / IMEI Assignment</th>
        <th style="padding:10px;text-align:center;">Qty</th>
        <th style="padding:10px;text-align:right;">Unit Price</th>
        <th style="padding:10px;text-align:right;">Line Total</th>
      </tr>
    </thead>
    <tbody>
      ${rowsHtml}
    </tbody>
  </table>

  <div style="margin-top:24px;display:flex;justify-content:flex-end;">
    <table style="width:320px;font-size:14px;border-collapse:collapse;">
      <tr>
        <td style="padding:6px 0;color:#475569;">Subtotal (Ex-VAT):</td>
        <td style="padding:6px 0;text-align:right;">${formatGBP(order.subtotal)}</td>
      </tr>
      <tr>
        <td style="padding:6px 0;color:#475569;">Handling &amp; Insured Courier:</td>
        <td style="padding:6px 0;text-align:right;">${formatGBP(order.serviceCharge)}</td>
      </tr>
      <tr>
        <td style="padding:6px 0;color:#475569;">UK Standard VAT (20%):</td>
        <td style="padding:6px 0;text-align:right;">${formatGBP(order.vatAmount)}</td>
      </tr>
      <tr style="border-top:2px solid #0f172a;font-size:16px;font-weight:700;">
        <td style="padding:10px 0;">Total Due (GBP):</td>
        <td style="padding:10px 0;text-align:right;color:#0284c7;">${formatGBP(order.totalAmount)}</td>
      </tr>
    </table>
  </div>

  <p style="margin-top:28px;font-size:12px;color:#64748b;border-top:1px solid #e2e8f0;padding-top:12px;">
    Generated by ApexUK Billing &amp; Dispatch Agent. Warranty coverage applies strictly to the listed Serial/IMEI numbers from the invoice issue date.
  </p>
</body>
</html>`;
}

export function downloadUkVatInvoice(order: Order): void {
  const html = buildUkVatInvoiceHtml(order);
  const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${order.invoiceNumber || order.orderNumber}-UK-VAT-Invoice.html`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
