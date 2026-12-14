/** NovaCRM CPQ Quotes & Line-Item Pricing View */
import { escapeHtml } from '../utils/security.js';
import { formatCurrency, formatDate } from '../utils/formatters.js';
import { paginate } from '../utils/query.js';
import { QUOTE_STATUSES, calculateQuoteTotals } from '../modules/quotes.js';
import { TEAM_OWNERS } from '../core/config.js';
import { badge, emptyState, formField, paginationBar, selectField, statCard } from '../ui/components.js';

/** Render quotes management table with status filter, subtotal/tax breakdown, and print preview action. */
export function renderQuotesView(db = {}, filterState = {}) {
  const { search = '', status = 'All', page = 1, pageSize = 15 } = filterState;
  const currency = db.settings?.currency || 'INR';
  const quotes = db.quotes || [];

  const filtered = quotes.filter(q => {
    if (status !== 'All' && q.status !== status) return false;
    if (!search.trim()) return true;
    const term = search.trim().toLowerCase();
    return `${q.quoteNumber || ''} ${q.title || ''} ${q.company || ''} ${q.owner || ''}`.toLowerCase().includes(term);
  });

  const paged = paginate(filtered, page, pageSize);
  const acceptedVal = quotes.filter(q => q.status === 'Accepted').reduce((s, q) => s + Number(q.total || 0), 0);
  const pendingVal = quotes.filter(q => q.status === 'Sent').reduce((s, q) => s + Number(q.total || 0), 0);

  return `<div class="page-head">
    <div><h1>CPQ Quotes</h1><p>Generate structured proposals with volume pricing, discounts, taxes, and print-ready previews</p></div>
    <div class="top-actions">
      <button type="button" class="btn" data-action="exportCsv" data-entity="quotes">Export CSV</button>
      <button type="button" class="btn primary" data-action="openQuote">+ New Quote</button>
    </div>
  </div>
  <div class="grid stats">
    ${statCard('Total Quotes', quotes.length)}
    ${statCard('Sent Value', formatCurrency(pendingVal, currency))}
    ${statCard('Accepted Value', formatCurrency(acceptedVal, currency))}
    ${statCard('Filtered Matches', filtered.length)}
  </div>
  <br>
  <div class="card">
    <div class="toolbar">
      <input type="search" aria-label="Filter quotes" placeholder="Search quote number, title, or company..." value="${escapeHtml(search)}" data-filter="quotes.search">
      <select aria-label="Quote status filter" data-filter="quotes.status">
        ${['All', ...QUOTE_STATUSES].map(st => `<option value="${st}" ${status === st ? 'selected' : ''}>${st === 'All' ? 'All statuses' : st}</option>`).join('')}
      </select>
    </div>
    <div class="table-wrap"><table class="table">
      <thead><tr>
        <th scope="col">Quote #</th>
        <th scope="col">Title</th>
        <th scope="col">Company</th>
        <th scope="col">Status</th>
        <th scope="col">Total</th>
        <th scope="col">Valid Until</th>
        <th scope="col">Actions</th>
      </tr></thead>
      <tbody>
        ${paged.items.length
          ? paged.items.map(q => {
            const totals = q.total != null ? q : calculateQuoteTotals(q.items, q.discountPercent, q.taxPercent);
            return `<tr>
              <td><code>${escapeHtml(q.quoteNumber || q.id)}</code></td>
              <td><strong>${escapeHtml(q.title)}</strong><br><small class="muted">${(q.items || []).length} line item(s)</small></td>
              <td>${escapeHtml(q.company || '—')}</td>
              <td>${badge(q.status || 'Draft')}</td>
              <td><strong>${escapeHtml(formatCurrency(totals.total || 0, currency))}</strong></td>
              <td>${q.validUntil ? escapeHtml(formatDate(q.validUntil)) : '—'}</td>
              <td>
                <button type="button" class="btn sm" data-action="previewQuote" data-id="${escapeHtml(q.id)}">Preview</button>
                <button type="button" class="btn sm" data-action="openQuote" data-id="${escapeHtml(q.id)}">Edit</button>
                <button type="button" class="btn sm danger" data-action="deleteRecord" data-entity="quotes" data-id="${escapeHtml(q.id)}">Delete</button>
              </td>
            </tr>`;
          }).join('')
          : emptyState('No quotes found', 7)}
      </tbody>
    </table></div>
    ${paginationBar(paged)}
  </div>`;
}

/** Render CPQ quote builder modal with line items editor, discount, tax rate, and live total preview. */
export function renderQuoteFormModal(quote = null, deals = [], products = [], errors = {}) {
  const q = quote || {
    title: '',
    dealId: '',
    company: '',
    owner: 'Priya',
    status: 'Draft',
    discountPercent: 0,
    taxPercent: 18,
    validUntil: '',
    items: products.length ? [{ name: products[0].name, qty: 1, unitPrice: products[0].price }] : [{ name: 'Platform License', qty: 1, unitPrice: 1000 }]
  };
  const isEdit = Boolean(quote && quote.id);
  const totals = calculateQuoteTotals(q.items, q.discountPercent, q.taxPercent);
  const dealOptions = [{ value: '', label: '-- No Linked Deal --' }, ...deals.map(d => ({ value: d.id, label: d.title || d.name || d.id }))];

  return `<h2>${isEdit ? 'Edit' : 'New'} CPQ Quote</h2>
    <form id="quoteForm" data-entity-form="quotes" data-id="${isEdit ? escapeHtml(q.id) : ''}">
      <div class="form-grid">
        ${formField('qTitle', 'Quote Title', q.title, { required: true, error: errors.title, full: true })}
        ${formField('qCompany', 'Company Name', q.company || '', { error: errors.company })}
        ${selectField('qDeal', 'Linked Deal', dealOptions, q.dealId || '')}
        ${selectField('qStatus', 'Status', QUOTE_STATUSES, q.status || 'Draft')}
        ${selectField('qOwner', 'Owner', TEAM_OWNERS, q.owner || 'Priya')}
        ${formField('qDiscount', 'Discount (%)', q.discountPercent ?? 0, { type: 'number', error: errors.discountPercent })}
        ${formField('qTax', 'Tax Rate (%)', q.taxPercent ?? 18, { type: 'number', error: errors.taxPercent })}
        ${formField('qValid', 'Valid Until', q.validUntil || '', { type: 'date' })}
      </div>
      <h3 style="margin-top:14px">Line Items</h3>
      ${errors.items ? `<div class="field-error" role="alert">${escapeHtml(errors.items)}</div>` : ''}
      <div id="quoteItemsList" style="display:flex;flex-direction:column;gap:8px;margin-bottom:10px">
        ${(q.items || []).map((item, idx) => `<div class="form-grid" data-quote-item="${idx}">
          <div class="field"><label for="qiName_${idx}">Item Description</label><input id="qiName_${idx}" name="itemName" value="${escapeHtml(item.name || '')}" required></div>
          <div class="field"><label for="qiQty_${idx}">Qty &times; Unit Price</label><div style="display:flex;gap:6px"><input id="qiQty_${idx}" name="itemQty" type="number" min="1" value="${Number(item.qty ?? 1)}" style="width:70px"><input id="qiPrice_${idx}" name="itemPrice" type="number" min="0" value="${Number(item.unitPrice ?? 0)}"></div></div>
        </div>`).join('')}
      </div>
      <div class="card" style="padding:12px;margin-bottom:12px">
        <strong>Subtotal:</strong> ${totals.subtotal} | <strong>Discount:</strong> -${totals.discountAmount} | <strong>Tax:</strong> +${totals.taxAmount} | <strong>Grand Total:</strong> ${totals.total}
      </div>
      <div class="modal-foot">
        <button type="button" class="btn" data-action="closeModal">Cancel</button>
        <button type="submit" class="btn primary">Save Quote</button>
      </div>
    </form>`;
}

/** Render a printable client-facing quote proposal preview modal. */
export function renderQuotePreviewModal(quote, currency = 'INR') {
  if (!quote) return '<div class="empty">Quote not found</div>';
  const totals = calculateQuoteTotals(quote.items, quote.discountPercent, quote.taxPercent);
  return `<div class="printable-quote">
    <div style="display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:16px">
      <div><h2>${escapeHtml(quote.title)}</h2><small class="muted">${escapeHtml(quote.quoteNumber || quote.id)} • Prepared for ${escapeHtml(quote.company || 'Client')}</small></div>
      ${badge(quote.status || 'Draft')}
    </div>
    <table class="table">
      <thead><tr><th>Item</th><th>Qty</th><th>Unit Price</th><th>Line Total</th></tr></thead>
      <tbody>
        ${(quote.items || []).map(it => {
          const qty = Number(it.qty ?? it.quantity ?? 1);
          const up = Number(it.unitPrice ?? it.price ?? 0);
          return `<tr><td>${escapeHtml(it.name || 'Item')}</td><td>${qty}</td><td>${escapeHtml(formatCurrency(up, currency))}</td><td>${escapeHtml(formatCurrency(qty * up, currency))}</td></tr>`;
        }).join('')}
      </tbody>
    </table>
    <div style="margin-top:14px;text-align:right">
      <div>Subtotal: ${escapeHtml(formatCurrency(totals.subtotal, currency))}</div>
      <div>Discount (${Number(quote.discountPercent || 0)}%): -${escapeHtml(formatCurrency(totals.discountAmount, currency))}</div>
      <div>Tax (${Number(quote.taxPercent ?? 18)}%): +${escapeHtml(formatCurrency(totals.taxAmount, currency))}</div>
      <h3 style="margin:6px 0">Total: ${escapeHtml(formatCurrency(totals.total, currency))}</h3>
    </div>
    <div class="modal-foot no-print">
      <button type="button" class="btn" data-action="closeModal">Close</button>
      <button type="button" class="btn primary" data-action="printPage">Print Proposal</button>
    </div>
  </div>`;
}
