(function () {
  'use strict';

  var STORAGE_KEY = 'foodDistributionErp.v2';
  var seedState = {
    products: [
      { sku: 'RICE-25', name: 'أرز مصري 25 كجم', unit: 'شيكارة', qty: 120, min: 30, cost: 710, price: 790 },
      { sku: 'OIL-12', name: 'زيت ذرة كرتونة 12', unit: 'كرتونة', qty: 75, min: 20, cost: 880, price: 965 },
      { sku: 'SUGAR-50', name: 'سكر أبيض 50 كجم', unit: 'شيكارة', qty: 44, min: 25, cost: 1670, price: 1810 }
    ],
    partners: [
      { code: 'C-001', name: 'ماركت الهدى', type: 'عميل', phone: '01000000001', balance: 14800 },
      { code: 'C-002', name: 'سوبر ماركت المدينة', type: 'عميل', phone: '01000000002', balance: 7300 },
      { code: 'S-001', name: 'شركة الدلتا للأغذية', type: 'مورد', phone: '01000000003', balance: -22500 }
    ],
    sales: [
      { id: 'SO-1001', date: '2026-05-02', customer: 'ماركت الهدى', sku: 'RICE-25', qty: 10, total: 7900, status: 'تم التسليم' },
      { id: 'SO-1002', date: '2026-05-03', customer: 'سوبر ماركت المدينة', sku: 'OIL-12', qty: 6, total: 5790, status: 'قيد التحصيل' }
    ],
    purchases: [
      { id: 'PO-2001', date: '2026-05-01', supplier: 'شركة الدلتا للأغذية', sku: 'SUGAR-50', qty: 20, total: 33400, status: 'مستلمة' }
    ],
    journals: [
      { date: '2026-05-02', account: 'المبيعات', debit: 0, credit: 7900, note: 'فاتورة SO-1001' },
      { date: '2026-05-02', account: 'العملاء', debit: 7900, credit: 0, note: 'استحقاق عميل' },
      { date: '2026-05-01', account: 'المخزون', debit: 33400, credit: 0, note: 'استلام PO-2001' }
    ]
  };
  var state = loadState();

  function clone(value) { return JSON.parse(JSON.stringify(value)); }
  function loadState() {
    var raw = window.localStorage ? localStorage.getItem(STORAGE_KEY) : null;
    return raw ? JSON.parse(raw) : clone(seedState);
  }
  function saveState() { if (window.localStorage) localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); }
  function money(value) { return Number(value || 0).toLocaleString('ar-EG') + ' ج.م'; }
  function today() { var d = new Date(); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function pad(n) { return n < 10 ? '0' + n : String(n); }
  function findProduct(sku) { for (var i = 0; i < state.products.length; i += 1) if (state.products[i].sku === sku) return state.products[i]; return null; }
  function productName(sku) { var product = findProduct(sku); return product ? product.name : sku; }
  function sum(items, key) { var total = 0; for (var i = 0; i < items.length; i += 1) total += Number(items[i][key] || 0); return total; }

  function mountNavigation() {
    var buttons = document.querySelectorAll('.nav-item');
    for (var i = 0; i < buttons.length; i += 1) {
      buttons[i].onclick = function () {
        for (var b = 0; b < buttons.length; b += 1) buttons[b].className = buttons[b].className.replace(' active', '');
        var views = document.querySelectorAll('.view');
        for (var v = 0; v < views.length; v += 1) views[v].className = 'view';
        this.className += ' active';
        document.getElementById(this.getAttribute('data-view')).className = 'view active-view';
        document.getElementById('view-title').innerHTML = this.innerHTML;
        render();
      };
    }
    document.getElementById('seed-data').onclick = function () { state = clone(seedState); saveState(); render(); };
    document.getElementById('reset-data').onclick = function () { state = { products: [], partners: [], sales: [], purchases: [], journals: [] }; saveState(); render(); };
  }

  function metric(label, value, hint) { return '<article class="card metric"><p class="label">' + label + '</p><p class="value">' + value + '</p><p class="hint">' + (hint || '') + '</p></article>'; }
  function renderTable(title, description, columns, rows) {
    var head = '', body = '', i, c;
    for (c = 0; c < columns.length; c += 1) head += '<th>' + columns[c].label + '</th>';
    if (rows.length) {
      for (i = 0; i < rows.length; i += 1) {
        body += '<tr>';
        for (c = 0; c < columns.length; c += 1) body += '<td>' + (columns[c].render ? columns[c].render(rows[i]) : rows[i][columns[c].key]) + '</td>';
        body += '</tr>';
      }
    } else body = '<tr><td colspan="' + columns.length + '">لا توجد بيانات مسجلة.</td></tr>';
    return '<div class="card table-card"><div class="card-header"><div><h3>' + title + '</h3><p>' + description + '</p></div></div><div class="table-wrap"><table><thead><tr>' + head + '</tr></thead><tbody>' + body + '</tbody></table></div></div>';
  }
  function renderForm(title, fields, submitText, handlerName) {
    var html = '<form class="card" data-handler="' + handlerName + '"><div class="card-header"><div><h3>' + title + '</h3><p>أدخل البيانات ثم اضغط حفظ.</p></div></div><div class="form-grid">';
    for (var i = 0; i < fields.length; i += 1) html += '<label>' + fields[i].label + '<input name="' + fields[i].name + '" type="' + (fields[i].type || 'text') + '" min="0" step="0.01" required></label>';
    return html + '<button class="form-actions" type="submit">' + submitText + '</button></div></form>';
  }
  function saleColumns() { return [
    { label: 'رقم الأمر', key: 'id' }, { label: 'التاريخ', key: 'date' }, { label: 'العميل', key: 'customer' },
    { label: 'الصنف', render: function (r) { return productName(r.sku); } }, { label: 'الكمية', key: 'qty' },
    { label: 'الإجمالي', render: function (r) { return money(r.total); } }, { label: 'الحالة', render: function (r) { return '<span class="badge">' + r.status + '</span>'; } }
  ]; }

  function renderDashboard() {
    var stockValue = 0, due = 0, lowStock = 0, i;
    for (i = 0; i < state.products.length; i += 1) { stockValue += state.products[i].qty * state.products[i].cost; if (state.products[i].qty <= state.products[i].min) lowStock += 1; }
    for (i = 0; i < state.partners.length; i += 1) if (state.partners[i].type === 'عميل') due += state.partners[i].balance;
    return '<div class="grid cols-4">' + metric('قيمة المخزون', money(stockValue), 'بسعر التكلفة') + metric('مبيعات الشهر', money(sum(state.sales, 'total')), 'إجمالي الفواتير') + metric('أرصدة العملاء', money(due), 'مبالغ مستحقة') + metric('تنبيهات المخزون', lowStock, 'أصناف وصلت لحد الطلب') + '</div>' + renderTable('آخر حركات المبيعات', 'متابعة أوامر البيع والتحصيل.', saleColumns(), state.sales);
  }
  function renderInventory() { return renderForm('إضافة صنف للمخزون', [{ label: 'كود الصنف', name: 'sku' }, { label: 'اسم الصنف', name: 'name' }, { label: 'الوحدة', name: 'unit' }, { label: 'الكمية', name: 'qty', type: 'number' }, { label: 'حد الطلب', name: 'min', type: 'number' }, { label: 'تكلفة الشراء', name: 'cost', type: 'number' }, { label: 'سعر البيع', name: 'price', type: 'number' }], 'حفظ الصنف', 'product') + renderTable('كارت الصنف والمخزون', 'قائمة الأصناف وحدود إعادة الطلب.', [{ label: 'الكود', key: 'sku' }, { label: 'الصنف', key: 'name' }, { label: 'الوحدة', key: 'unit' }, { label: 'الرصيد', key: 'qty' }, { label: 'حد الطلب', key: 'min' }, { label: 'التكلفة', render: function (r) { return money(r.cost); } }, { label: 'سعر البيع', render: function (r) { return money(r.price); } }, { label: 'الحالة', render: function (r) { return '<span class="badge ' + (r.qty <= r.min ? 'warn' : '') + '">' + (r.qty <= r.min ? 'اطلب شراء' : 'متوفر') + '</span>'; } }], state.products); }
  function renderSales() { return renderForm('أمر بيع جديد', [{ label: 'العميل', name: 'customer' }, { label: 'كود الصنف', name: 'sku' }, { label: 'الكمية', name: 'qty', type: 'number' }], 'إنشاء فاتورة', 'sale') + renderTable('فواتير المبيعات', 'أوامر البيع وربطها بالمخزون والحسابات.', saleColumns(), state.sales); }
  function renderPurchases() { return renderForm('أمر شراء جديد', [{ label: 'المورد', name: 'supplier' }, { label: 'كود الصنف', name: 'sku' }, { label: 'الكمية', name: 'qty', type: 'number' }], 'تسجيل شراء', 'purchase') + renderTable('أوامر الشراء', 'مشتريات الأصناف وتحديث المخزون.', [{ label: 'رقم الأمر', key: 'id' }, { label: 'التاريخ', key: 'date' }, { label: 'المورد', key: 'supplier' }, { label: 'الصنف', render: function (r) { return productName(r.sku); } }, { label: 'الكمية', key: 'qty' }, { label: 'الإجمالي', render: function (r) { return money(r.total); } }, { label: 'الحالة', render: function (r) { return '<span class="badge">' + r.status + '</span>'; } }], state.purchases); }
  function renderPartners() { return renderForm('إضافة عميل أو مورد', [{ label: 'الكود', name: 'code' }, { label: 'الاسم', name: 'name' }, { label: 'النوع: عميل/مورد', name: 'type' }, { label: 'الهاتف', name: 'phone' }], 'حفظ الحساب', 'partner') + renderTable('دليل العملاء والموردين', 'بيانات الاتصال والأرصدة الافتتاحية.', [{ label: 'الكود', key: 'code' }, { label: 'الاسم', key: 'name' }, { label: 'النوع', key: 'type' }, { label: 'الهاتف', key: 'phone' }, { label: 'الرصيد', render: function (r) { return money(r.balance); } }], state.partners); }
  function renderFinance() { return renderTable('دفتر اليومية', 'قيود تلقائية مبسطة من المبيعات والمشتريات.', [{ label: 'التاريخ', key: 'date' }, { label: 'الحساب', key: 'account' }, { label: 'مدين', render: function (r) { return money(r.debit); } }, { label: 'دائن', render: function (r) { return money(r.credit); } }, { label: 'البيان', key: 'note' }], state.journals); }
  function renderReports() { var margin = sum(state.sales, 'total'), i, product; for (i = 0; i < state.sales.length; i += 1) { product = findProduct(state.sales[i].sku); margin -= (product ? product.cost : 0) * state.sales[i].qty; } return '<div class="grid cols-2">' + metric('مجمل الربح التقديري', money(margin), 'مبيعات ناقص تكلفة الأصناف') + metric('عدد أوامر الشراء', state.purchases.length, 'حركات التوريد المسجلة') + '</div>' + renderTable('تقرير الأصناف الراكدة والمنخفضة', 'مؤشر سريع لقرارات الشراء والتوزيع.', [{ label: 'الكود', key: 'sku' }, { label: 'الصنف', key: 'name' }, { label: 'الرصيد', key: 'qty' }, { label: 'حد الطلب', key: 'min' }, { label: 'التوصية', render: function (r) { return '<span class="badge ' + (r.qty <= r.min ? 'danger' : '') + '">' + (r.qty <= r.min ? 'شراء عاجل' : 'متابعة') + '</span>'; } }], state.products); }

  var renderers = { dashboard: renderDashboard, inventory: renderInventory, sales: renderSales, purchases: renderPurchases, partners: renderPartners, finance: renderFinance, reports: renderReports };
  function render() {
    var id, forms, i;
    for (id in renderers) if (renderers.hasOwnProperty(id)) document.getElementById(id).innerHTML = renderers[id]();
    forms = document.querySelectorAll('form[data-handler]');
    for (i = 0; i < forms.length; i += 1) forms[i].onsubmit = handleSubmit;
  }
  function readForm(form) { var data = {}, fields = form.querySelectorAll('input'); for (var i = 0; i < fields.length; i += 1) data[fields[i].name] = fields[i].value; return data; }
  function handleSubmit(event) {
    if (event.preventDefault) event.preventDefault(); else event.returnValue = false;
    var form = event.currentTarget || event.srcElement;
    var data = readForm(form);
    if (form.getAttribute('data-handler') === 'product') state.products.push({ sku: data.sku, name: data.name, unit: data.unit, qty: +data.qty, min: +data.min, cost: +data.cost, price: +data.price });
    if (form.getAttribute('data-handler') === 'partner') state.partners.push({ code: data.code, name: data.name, type: data.type, phone: data.phone, balance: 0 });
    if (form.getAttribute('data-handler') === 'sale') addSale(data);
    if (form.getAttribute('data-handler') === 'purchase') addPurchase(data);
    saveState(); render(); return false;
  }
  function addSale(data) {
    var product = findProduct(data.sku), qty, total;
    if (!product) { alert('كود الصنف غير موجود'); return; }
    qty = +data.qty; if (product.qty < qty) { alert('الرصيد غير كافٍ'); return; }
    total = qty * product.price; product.qty -= qty;
    state.sales.push({ id: 'SO-' + (1001 + state.sales.length), date: today(), customer: data.customer, sku: data.sku, qty: qty, total: total, status: 'قيد التحصيل' });
    state.journals.push({ date: today(), account: 'العملاء', debit: total, credit: 0, note: 'فاتورة بيع' }, { date: today(), account: 'المبيعات', debit: 0, credit: total, note: 'فاتورة بيع' });
  }
  function addPurchase(data) {
    var product = findProduct(data.sku), qty, total;
    if (!product) { alert('كود الصنف غير موجود'); return; }
    qty = +data.qty; total = qty * product.cost; product.qty += qty;
    state.purchases.push({ id: 'PO-' + (2001 + state.purchases.length), date: today(), supplier: data.supplier, sku: data.sku, qty: qty, total: total, status: 'مستلمة' });
    state.journals.push({ date: today(), account: 'المخزون', debit: total, credit: 0, note: 'أمر شراء' }, { date: today(), account: 'الموردين', debit: 0, credit: total, note: 'أمر شراء' });
  }

  mountNavigation();
  render();
}());
