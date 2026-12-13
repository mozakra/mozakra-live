/**
 * أدوات DOM صغيرة: إنشاء عناصر، هروب النصوص، ربط الأحداث.
 * كل الشاشات بتستخدم الدوال دي عشان مفيش innerHTML فيه نص مستخدم.
 */

/** هروب أي نص بيتحط في HTML */
export function esc(value) {
  return String(value == null ? '' : value)
    // محارف التحكم الاتجاهية (U+202A..U+202E وU+2066..U+2069) بتقلب عرض الاسم،
    // ومفيش أي استخدام شرعي ليها في اسم ملف أو جلسة أو حساب.
    .replace(/[\u202A-\u202E\u2066-\u2069]/g, '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * سطر ميتاداتا: كل قطعة في <bdi> لوحدها والفاصل بينهم بـ CSS.
 * السبب: القطع فيها لاتيني وأرقام (اسم الرفاع، الحجم) جنب عربي،
 * ولو سابوهم نص واحد المتصفح بيلمّ اللاتيني والأرقام في مقطع واحد
 * فيطلع «Sess Perf Test 343 · KB» بدل الترتيب الطبيعي.
 * محارف العزل (U+2066) مش بتنفع هنا لأن esc بيشيلها.
 */
export function metaHtml(parts) {
  const items = (parts || []).filter(Boolean).map(function (p) {
    return '<bdi class="fmi">' + esc(p) + '</bdi>';
  });
  return '<span class="fm">' + items.join('') + '</span>';
}

/** اختصار querySelector */
export function qs(sel, root) { return (root || document).querySelector(sel); }

/** اختصار querySelectorAll كـ array */
export function qsa(sel, root) {
  return Array.prototype.slice.call((root || document).querySelectorAll(sel));
}

/** ربط حدث بنجاح لعدة عناصر */
export function on(root, sel, event, handler) {
  qsa(sel, root).forEach(function (el) { el.addEventListener(event, handler); });
}

/** تفريغ عنصر */
export function clear(el) { while (el && el.firstChild) el.removeChild(el.firstChild); }

/** إنشاء عنصر بسرعة: el('div', {class:'x'}, 'نص') */
export function el(tag, attrs, children) {
  const node = document.createElement(tag);
  if (attrs) {
    Object.keys(attrs).forEach(function (k) {
      if (k === 'class') node.className = attrs[k];
      else if (k.indexOf('on') === 0) node.addEventListener(k.slice(2), attrs[k]);
      else if (attrs[k] != null) node.setAttribute(k, attrs[k]);
    });
  }
  if (children != null) {
    (Array.isArray(children) ? children : [children]).forEach(function (c) {
      node.appendChild(typeof c === 'string' ? document.createTextNode(c) : c);
    });
  }
  return node;
}

/** تعطيل/تشغيل زرار أثناء العمليات */
export function busy(button, isBusy, labelWhenBusy) {
  if (!button) return;
  if (isBusy) {
    button.dataset.label = button.textContent;
    button.textContent = labelWhenBusy || '…';
    button.disabled = true;
  } else {
    if (button.dataset.label) button.textContent = button.dataset.label;
    button.disabled = false;
  }
}

/** تحويل تاريخ-وقت محلي من input datetime-local لـ ISO */
export function localInputToIso(value) {
  if (!value) return null;
  const d = new Date(value);
  return isNaN(d.getTime()) ? null : d.toISOString();
}

/** قيمة input datetime-local من تاريخ */
export function isoToLocalInput(iso) {
  const d = iso ? new Date(iso) : new Date(Date.now() + 30 * 60000);
  const pad = function (n) { return String(n).padStart(2, '0'); };
  return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()) +
    'T' + pad(d.getHours()) + ':' + pad(d.getMinutes());
}

/**
 * رسالة خطأ تصلح للعرض: العربي زي ما هو، وأي رسالة إنجليزية خام من السيرفر
 * بتتحول لكلام عام. التفاصيل الأصلية بتتسجل في الـconsole من errors.js.
 */
export function safeMsg(err) {
  const m = String((err && err.message) || err || '').trim();
  if (!m) return 'حصل خطأ غير متوقع، جرب تاني';
  if (/[\u0600-\u06FF]/.test(m)) return m;
  return 'حصل خطأ غير متوقع، جرب تاني';
}

/**
 * نوع الرفض اللي رجع من السيرفر: 'phone' (رقم مكرر)، 'email' (إيميل مكرر)،
 * 'phoneFormat' (رقم مش مصري)، أو '' لو مش واحد منهم.
 * الأشكال المقاسة من السيرفر نفسه:
 *   رقم مكرر   → HTTP 500 مع {code:'23505', message:'...profile_private_whatsapp_key...'}
 *   إيميل مكرر  → HTTP 422 مع {error_code:'user_already_exists'}
 *   رقم مش مصري → 22023 (500 في التسجيل و400 في تعديل الحساب)
 * الحالة (500/400/422) مش إشارة لوحدها، فبنطابق على الكود واسم القيد والنص.
 */
export function dupKind(err) {
  const code = String((err && (err.code || err.error_code || err.statusCode)) || '');
  const msg = String((err && (err.message || err.error_description || err.msg)) || '');
  const blob = code + ' ' + msg;
  if (/23505/.test(blob) || /profile_private_whatsapp_key/i.test(blob) ||
      (/duplicate key/i.test(msg) && /whatsapp/i.test(blob))) return 'phone';
  if (/22023/.test(blob) || /لازم يكون مصري/.test(msg)) return 'phoneFormat';
  if (/user_already_exists/i.test(blob) || /already registered/i.test(msg) ||
      (/already exists/i.test(msg) && /email/i.test(blob))) return 'email';
  return '';
}
