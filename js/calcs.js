// Calculators (page "Расчёты"). Add one only when it computes something the course actually uses
// and every formula and norm in it has a source (show the chips under the result).
(function () {
  const el = VO.el;
  const num = v => { const x = parseFloat(String(v).replace(',', '.')); return isFinite(x) ? x : NaN; };
  const f1 = x => (isFinite(x) ? (Math.round(x * 10) / 10).toString().replace('.', ',') : '—');

  function field(label, input, unit) {
    return el('label', {}, el('span', {}, label, unit ? el('span', { class: 'unit' }, ' ' + unit) : null), input);
  }
  function inp(value, attrs) {
    return el('input', Object.assign({ type: 'number', value: String(value), step: 'any', min: '0' }, attrs || {}));
  }
  function srcLine(srcs, extra) {
    const p = el('p', { class: 'small muted' }, extra || '', ' ');
    srcs.forEach(s => p.append(VO.srcChip(s), ' '));
    return p;
  }
  VO.calcKit = { el, num, f1, field, inp, srcLine };

})();
