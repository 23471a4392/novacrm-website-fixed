/** NovaCRM Products & Tiered Pricing Catalog View */
import { escapeHtml } from '../utils/security.js';
import { formatCurrency } from '../utils/formatters.js';
import { paginate, sortItems } from '../utils/query.js';
import { filterProducts, computeTieredUnitPrice, summarizeProducts } from '../modules/products.js';
import { badge, emptyState, formField, paginationBar, selectField, statCard, textareaField } from '../ui/components.js';

/** Render product catalog with category filter, active status toggle, and volume tier previews. */
export function renderProductsView(db = {}, filterState = {}) {
  const {
    search = '',
    category = 'All',
    activeOnly = false,
    sortBy = 'name',
    sortDir = 'asc',
    page = 1,
    pageSize = 15
  } = filterState;

  const currency = db.settings?.currency || 'INR';
  const allProducts = db.products || [];
  const filtered = filterProducts(allProducts, { category, activeOnly, search });
  const sorted = sortItems(filtered, sortBy, sortDir);
  const paged = paginate(sorted, page, pageSize);
  const summary = summarizeProducts(filtered);
  const categories = ['All', ...new Set(allProducts.map(p => p.category).filter(Boolean)).values()];

  return `<div class="page-head">
    <div><h1>Products &amp; SKUs</h1><p>Manage catalog pricing, SKU availability, and enterprise volume discounts</p></div>
    <div class="top-actions">
      <button type="button" class="btn" data-action="exportCsv" data-entity="products">Export CSV</button>
      <button type="button" class="btn primary" data-action="openProduct">+ New Product</button>
    </div>
  </div>
  <div class="kpis">
    ${statCard('Catalog SKUs', summary.total)}
    ${statCard('Active SKUs', summary.activeCount)}
    ${statCard('Avg List Price', formatCurrency(summary.avgPrice, currency))}
    ${statCard('Categories', Object.keys(summary.byCategory).length)}
  </div>
  <div class="card">
    <div class="toolbar">
      <input type="search" aria-label="Filter products" placeholder="Search SKU or product name..." value="${escapeHtml(search)}" data-filter="products.search">
      <select aria-label="Category filter" data-filter="products.category">
        ${categories.map(cat => `<option value="${escapeHtml(cat)}" ${category === cat ? 'selected' : ''}>${cat === 'All' ? 'All categories' : escapeHtml(cat)}</option>`).join('')}
      </select>
      <label class="badge" style="cursor:pointer;gap:6px">
        <input type="checkbox" data-filter="products.activeOnly" ${activeOnly ? 'checked' : ''}> Active only
      </label>
    </div>
    <div class="table-wrap"><table class="table">
      <thead><tr>
        <th scope="col"><button type="button" class="btn sm" data-sort="sku">SKU</button></th>
        <th scope="col"><button type="button" class="btn sm" data-sort="name">Product</button></th>
        <th scope="col">Category</th>
        <th scope="col">Unit Price</th>
        <th scope="col">10+ Tier (8% off)</th>
        <th scope="col">50+ Tier (15% off)</th>
        <th scope="col">Status</th>
        <th scope="col">Actions</th>
      </tr></thead>
      <tbody>
        ${paged.items.length
          ? paged.items.map(p => {
            const p10 = computeTieredUnitPrice(p.price, 10);
            const p50 = computeTieredUnitPrice(p.price, 50);
            const isActive = p.active !== false;
            return `<tr>
              <td><code>${escapeHtml(p.sku)}</code></td>
              <td><strong>${escapeHtml(p.name)}</strong>${p.description ? `<br><small class="muted">${escapeHtml(p.description)}</small>` : ''}</td>
              <td>${escapeHtml(p.category || 'General')}</td>
              <td>${escapeHtml(formatCurrency(p.price || 0, currency))}</td>
              <td>${escapeHtml(formatCurrency(p10, currency))}</td>
              <td>${escapeHtml(formatCurrency(p50, currency))}</td>
              <td>${badge(isActive ? 'Active' : 'Inactive')}</td>
              <td>
                <button type="button" class="btn sm" data-action="openProduct" data-id="${escapeHtml(p.id)}">Edit</button>
                <button type="button" class="btn sm danger" data-action="deleteRecord" data-entity="products" data-id="${escapeHtml(p.id)}">Delete</button>
              </td>
            </tr>`;
          }).join('')
          : emptyState('No products match the current filter', 8)}
      </tbody>
    </table></div>
    ${paginationBar(paged)}
  </div>`;
}

/** Render product SKU create/edit modal form with pricing validation. */
export function renderProductFormModal(product = null, errors = {}) {
  const p = product || { sku: '', name: '', category: 'Software', price: 0, active: true, description: '' };
  const isEdit = Boolean(product && product.id);
  return `<h2>${isEdit ? 'Edit' : 'New'} Product</h2>
    <form id="productForm" data-entity-form="products" data-id="${isEdit ? escapeHtml(p.id) : ''}">
      <div class="form-grid">
        ${formField('pSku', 'SKU Code', p.sku || '', { required: true, error: errors.sku })}
        ${formField('pName', 'Product Name', p.name || '', { required: true, error: errors.name })}
        ${selectField('pCategory', 'Category', ['Software', 'Services', 'Add-On', 'Support', 'Hardware'], p.category || 'Software')}
        ${formField('pPrice', 'List Price', p.price ?? 0, { type: 'number', error: errors.price })}
        ${selectField('pActive', 'Availability', [{ value: 'true', label: 'Active' }, { value: 'false', label: 'Inactive' }], p.active === false ? 'false' : 'true')}
        ${textareaField('pDesc', 'Description', p.description || '')}
      </div>
      <div class="modal-foot">
        <button type="button" class="btn" data-action="closeModal">Cancel</button>
        <button type="submit" class="btn primary">Save Product</button>
      </div>
    </form>`;
}
