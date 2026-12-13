#!/usr/bin/env python3
"""بناء مجلد النشر: بصمة (hash) على كل ملفات الكود + index.html بيشاور على مجلد النسخة.

الفكرة: أي تعديل في JS أو CSS بيغيّر اسم المجلد، فالمتصفح عمره ما بيستخدم نسخة قديمة.
والـ index.html بيتقدّم بـ no-store من netlify.toml، فبيوصل جديد كل مرة.
"""
import hashlib
import os
import re
import shutil
import subprocess

SRC = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DIST = os.environ.get('DIST', '/downloads/dist')
ESBUILD = os.environ.get('ESBUILD', '/tmp/node_modules/.bin/esbuild')


def digest():
    """بصمة محتوى كل ملفات الكود (من غير vendor لأنه ثابت الإصدار)."""
    h = hashlib.md5()
    for folder in ('css', 'js'):
        for root, dirs, files in os.walk(os.path.join(SRC, folder)):
            dirs.sort()
            for name in sorted(files):
                if 'vendor' in root:
                    continue
                with open(os.path.join(root, name), 'rb') as f:
                    h.update(name.encode())
                    h.update(f.read())
    # الخطوط جزء من البصمة كمان: لو الملف اتغير لازم رقم النسخة يتغير (الخط بيتخدم من URL ثابت)
    fonts_dir = os.path.join(SRC, 'fonts')
    if os.path.isdir(fonts_dir):
        for name in sorted(os.listdir(fonts_dir)):
            with open(os.path.join(fonts_dir, name), 'rb') as f:
                h.update(name.encode())
                h.update(f.read())
    # index.html نفسه جزء من البصمة: أي تغيير في الـhead أو الـCSP لازم يغيّر رقم النسخة
    with open(os.path.join(SRC, 'index.html'), 'rb') as f:
        h.update(f.read())
    # سكربت البيلد نفسه: لو طريقة التصغير أو التجميع اتغيرت، لازم رقم النسخة يتغير
    with open(os.path.abspath(__file__), 'rb') as f:
        h.update(f.read())
    return h.hexdigest()[:8]


def main():
    ver = digest()
    # مش بنمسح dist: النسخ القديمة لازم تفضل موجودة (آخر 4) عشان أي كاش قديم يلاقي مجلده
    os.makedirs(DIST, exist_ok=True)
    target = os.path.join(DIST, 'v-' + ver)
    shutil.rmtree(target, ignore_errors=True)
    os.makedirs(target)
    # كل الـCSS في ملف واحد بترتيب الـ<link> في index.html: طلب شبكة واحد بدل 12
    with open(os.path.join(SRC, 'index.html'), encoding='utf-8') as f:
        src_html = f.read()
    css_files = re.findall(r'<link rel="stylesheet" href="css/([^"?]+)"', src_html)
    chunks = []
    for name in css_files:
        with open(os.path.join(SRC, 'css', name), encoding='utf-8') as f:
            chunks.append('/* ===== %s ===== */\n' % name + f.read())
    os.makedirs(os.path.join(target, 'css'))
    raw_css = os.path.join(target, 'css', 'raw.css')
    with open(raw_css, 'w', encoding='utf-8') as f:
        f.write('\n'.join(chunks))
    # تصغير الـCSS بنفس المحرك اللي بيصغّر الـJS (تعليقات ومسافات بتشيل ~30% من الحجم)
    subprocess.run([ESBUILD, raw_css, '--minify', '--outfile=' + os.path.join(target, 'css', 'app.css')], check=True)
    os.remove(raw_css)
    # الخطوط: بتتنسخ جوه مجلد النسخة، فمسارها ../fonts/ من جوه css/app.css
    fonts_src = os.path.join(SRC, 'fonts')
    if os.path.isdir(fonts_src):
        shutil.copytree(fonts_src, os.path.join(target, 'fonts'))
    os.makedirs(os.path.join(target, 'js', 'vendor'))
    shutil.copy(os.path.join(SRC, 'js', 'vendor', 'supabase.js'),
                os.path.join(target, 'js', 'vendor', 'supabase.js'))
    # باندل واحد: هيتحقن جوه الـHTML نفسه، فمفيش طلب شبكة تاني
    bundle_path = os.path.join(target, 'js', 'app.js')
    subprocess.run([
        ESBUILD, os.path.join(SRC, 'js', 'main.js'),
        '--bundle', '--minify', '--format=iife', '--target=es2015',
        '--legal-comments=none',
        '--define:__BUILD__="v-' + ver + '"',
        '--outfile=' + bundle_path
    ], check=True)

    html = src_html
    # كل ملفات الـCSS بقت ملف واحد
    html = re.sub(r'\s*<link rel="stylesheet" href="css/[^"]+">', '', html)
    # ستايل واحد غير حاجب: preload + onload بدل stylesheet عادي (القياس: FCP 2124 -> 556)
    # ومفيش <link rel=stylesheet> تاني معاه، وإلا يبقى تحميل مكرر وحجب حاصل حاصل
    css_link = ('  <link rel="preload" as="style" href="v-%s/css/app.css" onload="this.rel=\'stylesheet\'">\n'
                '  <noscript><link rel="stylesheet" href="v-%s/css/app.css"></noscript>\n</head>') % (ver, ver)
    html = html.replace('</head>', css_link, 1)
    # مسارات نسبية: الصفحة تشتغل من الجذر ومن أي مجلد فرعي (زي GitHub Pages /mozakra/)
    html = html.replace('href="css/', 'href="v-%s/css/' % ver)
    html = html.replace('href="fonts/', 'href="v-%s/fonts/' % ver)
    html = html.replace('<script src="js/vendor/supabase.js"></script>', '<script defer src="v-%s/js/vendor/supabase.js"></script>' % ver)
    # مش بنحقن كل حاجة: القياس بيّن إن الـinline الكامل بيكسب في LCP بس بيخسر في FCP.
    # بنسيب الملفات خارجية، والمهم إن الاتنين defer عشان يتحمّلوا مع بعض مش بالدور.
    html = html.replace('<script defer src="js/vendor/supabase.js"></script>',
                        '<script defer src="v-%s/js/vendor/supabase.js"></script>' % ver)
    html = html.replace('<script src="js/main.js"></script>',
                        '<script defer src="v-%s/js/app.js"></script>' % ver)
    html = html.replace('__BUILD__', ver)
    with open(os.path.join(DIST, 'index.html'), 'w', encoding='utf-8') as f:
        f.write(html)
    # 404.html: نسخة من نفس الصفحة، لأن GitHub Pages سيرفر ملفات ستاتيك ومفيش
    # سيرفر بيرد على /room/<id>. أي مسار مش موجود بياخد الصفحة دي، والراوتر بيقرا
    # المسار من العنوان ويكمّل. الصفحة بتتقدّم من مسار أعمق، فالمسارات النسبية
    # بتتحسب غلط: بنحط <base> بيتحدد من العنوان نفسه قبل أي ملف يتحمّل.
    base_script = """  <script>
    /* 404.html بيتقدّم لأي مسار مش موجود (زي /mozakra-live/room/<id>)، والمسارات
       النسبية جواه بتتحسب من المسار الغلط. بنحدد جذر المشروع من العنوان نفسه. */
    (function () {
      try {
        var known = { home: 1, library: 1, sessions: 1, me: 1, profile: 1, room: 1, session: 1,
          new: 1, admin: 1, auth: 1, signup: 1, reset: 1, file: 1, upload: 1, filter: 1,
          stats: 1, history: 1 };
        var segs = location.pathname.split('/').filter(Boolean);
        var cut = -1;
        for (var i = 0; i < segs.length; i++) { if (known[segs[i]]) { cut = i; break; } }
        if (cut > 1 && segs[0] === segs[1]) cut = 1;
        var root;
        if (cut === 0) root = '/';
        else if (cut > 0) root = '/' + segs.slice(0, cut).join('/') + '/';
        else root = segs.length > 1 ? '/' + segs[0] + '/' : '/';
        var b = document.createElement('base');
        b.href = root;
        document.head.appendChild(b);
      } catch (e) {}
    })();
  </script>
"""
    m = re.search(r'<meta http-equiv="Content-Security-Policy"[^>]*>\n', html)
    if m:
        html404 = html[:m.end()] + base_script + html[m.end():]
    else:
        html404 = html.replace('<head>', '<head>\n' + base_script, 1)
    with open(os.path.join(DIST, '404.html'), 'w', encoding='utf-8') as f:
        f.write(html404)
    # البنك الكامل كملف منفصل — آخر خطوة بعد ما app.js اتكتب.
    # بيتكتب في جذر النشر جنب index.html، والتطبيق بيجيبه بعد أول رسم.
    import json as _json
    bank_src = os.path.join(SRC, 'js', 'data', 'lines-bank.js')
    with open(bank_src, encoding='utf-8') as bf:
        raw = bf.read()
    bank = _json.loads(raw[raw.index('export const BANK = ') + len('export const BANK = '):].rstrip().rstrip(';'))
    with open(os.path.join(DIST, 'lines.json'), 'w', encoding='utf-8') as lf:
        _json.dump(bank, lf, ensure_ascii=False, separators=(',', ':'))
    # بصمة النسخة في ملف صغير: التطبيق بيقارنها بنفسه عشان مايفضلش على نسخة قديمة من الكاش
    with open(os.path.join(DIST, 'version.txt'), 'w') as vf:
        vf.write('v-' + ver)

    # آخر 3 نسخ: أي متصفح لسه على index.html قديم بيلاقي مجلده موجود.
    # المسح مش بيحصل هنا خالص — بيتعمل بسكربت منفصل بعد ساعة من النشر.
    keep = 3
    dirs = sorted([d for d in os.listdir(DIST)
                   if d.startswith('v-') and os.path.isdir(os.path.join(DIST, d))],
                  key=lambda d: os.path.getmtime(os.path.join(DIST, d)), reverse=True)
    for old_dir in dirs[keep:]:
        # بنسيبها في dist وبنطبع تحذير بس؛ المسح يدوي بعد ساعة
        print('OLD_VERSION_KEPT', old_dir)
    print(ver)


if __name__ == '__main__':
    main()
