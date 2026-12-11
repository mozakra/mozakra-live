/**
 * المكتبة: البحث والفلاتر والرفع كلهم هنا (ومش في أي تبويب تاني).
 * بحث في الأعلى، شيبس بتتزحلق أفقيًا، زرار رفع أساسي، والقايمة متقسّمة بالمادة.
 */
import { esc, busy, safeMsg, metaHtml } from '../dom.js';
import { t } from '../i18n.js';
import { toast } from '../components.js';
import { band, head, ctaBar } from '../design.js';
import { downloadUrl, registerDownload } from '../../data/library.js';
import { filtersHtml, optionsFor, mountFilters } from './lib-filters.js';
import { bytes, relDay, countOf } from '../../lib/format.js';
import { fileIcon, downloadIcon } from '../fileicon.js';

const KINDS = ['sheet', 'slide', 'exam', 'summary'];
const state = { dept: '', year: '', term: '', subject: '' };

/** نوع الملف بلابل عربي */
function kindLabel(k) {
  return k ? t('d.kind' + k.charAt(0).toUpperCase() + k.slice(1)) : '';
}

/** شريط البحث */
function searchBar(q) {
  // الرفع مش الإجراء الأساسي في المكتبة: زرار صغير جنب البحث
  return '<div class="libtop">' +
    '<div class="searchbar">' +
    '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" ' +
    'stroke-width="1.9" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="M16.5 16.5 21 21"/></svg>' +
    '<input type="search" id="lib-q" value="' + esc(q || '') + '" placeholder="' + esc(t('d.search')) + '">' +
    '</div>' +
    '<a class="btn-line btn-sm" id="lib-up" href="#/upload">' + esc(t('d.uploadFile')) + '</a>' +
    '</div>';
}

/** صف ملف: العنوان، النوع، الحجم، اللي رفعه، التاريخ */
function fileRow(f) {
  const who = (f.profiles && f.profiles.full_name) || '';
  const meta = metaHtml([kindLabel(f.kind), f.part ? t('d.part' + f.part.charAt(0).toUpperCase() + f.part.slice(1)) : '',
    f.byte_size ? bytes(f.byte_size) : '', who, relDay(f.created_at)]);
  return '<a class="frow2" href="#/file/' + esc(f.id) + '">' +
    '<span class="ftype">' + fileIcon(f.mime_type) + '</span>' +
    '<span class="fb"><span class="ft">' + esc(f.title) + '</span>' +
      meta + '</span>' +
    '<span class="fopen" data-dl="' + esc(f.id) + '" role="button" tabindex="0" title="' +
      esc(t('d.download')) + '" aria-label="' + esc(t('d.download')) + '">' + downloadIcon() + '</span></a>';
}

/** الحالة الفاضية: لو فيه فلتر/بحث شغال، تقول السبب وتقترح مسح الفلاتر */
function emptyState(q) {
  const filtering = Boolean(q || state.dept || state.year || state.term || state.subject);
  if (!filtering) {
    return '<div class="state-b">' + esc(t('library.empty')) + '</div>';
  }
  return '<div class="state-b">' + esc(t('d.noFilterResults')) +
    '<button type="button" class="btn-line mt" data-clear-f>' + esc(t('d.clearFilters')) + '</button></div>';
}

/** القايمة متقسّمة بالمادة */
function grouped(rows) {
  const order = [];
  const map = {};
  rows.forEach(function (f) {
    const name = (f.subjects && f.subjects.name) || t('d.sheets');
    if (!map[name]) { map[name] = []; order.push(name); }
    map[name].push(f);
  });
  return order.map(function (name) {
    return '<div class="section">' + esc(name) + '</div>' + map[name].map(fileRow).join('');
  }).join('');
}

/** الصفوف بعد الفلاتر الأربعة — على القايمة المحمّلة، من غير أي طلب شبكة */
function filterByChips(rows, st) {
  return rows.filter(function (f) {
    if (st.dept && (f.subjects ? f.subjects.department_id : null) !== st.dept) return false;
    if (st.subject && f.subject_id !== st.subject) return false;
    if (st.year && ((f.subjects && f.subjects.terms) ? f.subjects.terms.year_id : null) !== st.year) return false;
    if (st.term && String((f.subjects && f.subjects.terms ? f.subjects.terms.position : '') || '') !== st.term) return false;
    return true;
  });
}

/** شاشة المكتبة */
export function view(ctx) {
  const all = ctx.files || [];
  const me = ctx.me || {};
  const q = (ctx.q || '').trim();
  // مفيش فلتر متحدد تلقائي: المكتبة بتفتح على كل الأقسام لحد ما المستخدم يختار
  const opts = optionsFor(ctx, state);
  const rows = filterByChips(all, state).filter(function (f) {
    if (!q) return true;
    const hay = [f.title, f.subjects ? f.subjects.name : '', f.part || ''].join(' ');
    return hay.indexOf(q) > -1;
  });
  const subjects = [];
  all.forEach(function (f) {
    const n = f.subjects && f.subjects.name;
    if (n && !subjects.some(function (s) { return s.id === f.subject_id; })) {
      subjects.push({ id: f.subject_id, name: n });
    }
  });

  // الحاوية على الشريط وفلاتر عشان نغيّرهم لوحدهم من غير ما نلمس خانة البحث
  const html = '<div class="page">' +
    '<div id="lib-band">' + band([countOf(rows.length, 'file'), countOf(subjects.length, 'subject')]) + '</div>' +
    head('', t('nav.library')) +
    searchBar(q) +
    '<div id="lib-filters">' + filtersHtml(opts, state) + '</div>' +

    '<div id="lib-results" style="margin-top:18px">' +
      (rows.length ? grouped(rows) :
        emptyState(q)) +
    '</div></div>';

  return {
    html: html,
    mount: function (root) {
      // القاعدة الحالية: الصفوف بعد الفلاتر. البحث بيفلتر عليها هي كمان
      // القاعدة = الفلاتر بس (من غير نص البحث)، عشان مسح البحث يرجّع كل حاجة
      let base = filterByChips(all, state);
      function onFilter(key, id) {
        state[key] = id;
        if (key === 'dept') { state.year = ''; state.term = ''; state.subject = ''; }
        if (key === 'year') { state.term = ''; state.subject = ''; }
        if (key === 'term') { state.subject = ''; }
        // فلترة محلية: مفيش راوت جديد ولا إعادة رسم للشاشة كلها — بس النتائج والشيبس
        base = filterByChips(all, state);
        const o = optionsFor(ctx, state);
        const fr = root.querySelector('#lib-filters');
        if (fr) {
          fr.innerHTML = filtersHtml(o, state);
          mountFilters(root, o, state, onFilter);
        }
        const bd = root.querySelector('#lib-band');
        if (bd) bd.innerHTML = band([countOf(base.length, 'file'), countOf(subjects.length, 'subject')]);
        paintResults(qOf());
      }
      function qOf() {
        const el = root.querySelector('#lib-q');
        return el ? el.value : '';
      }
      mountFilters(root, opts, state, onFilter);
      const inp = root.querySelector('#lib-q');
      let timer = null;
      /**
       * الفلترة بتحصل هنا في المتصفح على القايمة المحمّلة، وبندرّس النتائج بس.
       * قبل كده كنا بنغيّر الراوت، فالصفحة كلها كانت بتترسم من جديد والـinput
       * بيتبني من الأول — الفوكس والمؤشر بيروحوا والحروف اللي بعد كده بتضيع.
       */
      function paintResults(term) {
        const box = root.querySelector('#lib-results');
        if (!box) return;
        const q2 = String(term || '').toLowerCase().trim();
        // البحث لكلمات: الفاصلة والمسافة فاصلين، وكل كلمة لازم تكون موجودة.
        // قبل كده كان بيقارن الجملة كلها زي ما هي، فـ«RT, comma» مكنتش بتلاقي حاجة.
        const words = q2.split(/[,\s]+/).filter(Boolean);
        const shown = words.length ? base.filter(function (f) {
          const hay = [f.title, f.subjects ? f.subjects.name : '', f.part || ''].join(' ').toLowerCase();
          return words.every(function (w) { return hay.indexOf(w) > -1; });
        }) : rows;
        box.innerHTML = shown.length ? grouped(shown) : emptyState(q2);
        bindDownloads(root, shown);
      }
      inp.addEventListener('input', function () {
        clearTimeout(timer);
        // 120ms: كفاية تمنع رصّ الفلترة، وقليلة عشان الكتابة تبان فورية
        timer = setTimeout(function () { paintResults(inp.value); }, 120);
      });
      root.addEventListener('click', function (e) {
        if (e.target.closest('[data-clear-f]')) {
          state.dept = ''; state.year = ''; state.term = ''; state.subject = '';
          const inp0 = root.querySelector('#lib-q');
          if (inp0) inp0.value = '';
          onFilter('none', '');
        }
      });
      function bindDownloads(scope, list) {
        Array.prototype.forEach.call(scope.querySelectorAll('[data-dl]'), function (b) {
          b.addEventListener('click', async function (ev) {
            ev.preventDefault();
            ev.stopPropagation();
            const f = list.filter(function (x) { return x.id === b.getAttribute('data-dl'); })[0];
            if (!f) return;
            busy(b, true);
            try {
              const url = await downloadUrl(f.storage_path);
              await registerDownload(f.id);
              window.open(url, '_blank', 'noopener');
            } catch (err) { toast(safeMsg(err)); }
            busy(b, false);
          });
        });
      }
      bindDownloads(root, rows);
      return function () { clearTimeout(timer); };
    }
  };
}
