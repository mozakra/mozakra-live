/**
 * أدوات غير متزامنة صغيرة.
 * withTimeout: بتحمي الواجهة من أي نداء شبكة بيعتمد — لو ما خلصش في الوقت، بيرجع خطأ مفهوم.
 */
export function withTimeout(promise, ms, message) {
  return new Promise(function (resolve, reject) {
    const timer = setTimeout(function () { reject(new Error(message)); }, ms);
    promise.then(
      function (v) { clearTimeout(timer); resolve(v); },
      function (e) { clearTimeout(timer); reject(e); }
    );
  });
}
