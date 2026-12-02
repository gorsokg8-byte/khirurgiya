// Drawing helpers for schemes (SVG) + example figure. Colours come from CSS classes (.vf …) in css/app.css,
// so every picture follows the light/dark theme. Figures for a course go to content/figs-*.js:
//   const { head, T, R, B, L, lab } = VO.svg;
//   VO.addFig('my-id', { caption: '…', src: ['B1:27'], svg: () => head(420, 200) + … + '</svg>' });
// Keep viewBox width ≤ 420: on a phone the picture is scaled to ~340 px and 12–13 px text stays readable.
(function () {
  const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const head = (w, h) => `<svg class="vf" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" xmlns="http://www.w3.org/2000/svg" role="img">` +
    '<defs><marker id="ar" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" class="ar"/></marker>' +
    '<marker id="arm" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" class="arm"/></marker></defs>';
  // text: cls 't' normal, 'tb' bold, 'tm' muted small, 'tl' literature colour; anchor 'start' | 'middle' | 'end'
  const T = (x, y, s, cls, anchor) => `<text x="${x}" y="${y}" class="${cls || 't'}"${anchor ? ` text-anchor="${anchor}"` : ''}>${esc(s)}</text>`;
  // shapes: cls 'bx' plain box, 'bxa' accent, 'bxl' literature, 'bxw' warn, 'bxo' ok, 'bxd' diff; 'ln' line, 'lm' thin muted, 'ld' dashed
  const R = (x, y, w, h, cls, rx) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx == null ? 6 : rx}" class="${cls || 'bx'}"/>`;
  const C = (cx, cy, r, cls) => `<circle cx="${cx}" cy="${cy}" r="${r}" class="${cls || 'bx'}"/>`;
  const E = (cx, cy, rx, ry, cls) => `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" class="${cls || 'bx'}"/>`;
  const L = (x1, y1, x2, y2, cls, arrow, style) => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" class="${cls || 'ln'}"${arrow ? ` marker-end="url(#${arrow === true ? 'ar' : arrow})"` : ''}${style ? ` style="${style}"` : ''}/>`;
  const P = (d, cls, arrow, style) => `<path d="${d}" class="${cls || 'ln'}"${arrow ? ` marker-end="url(#${arrow === true ? 'ar' : arrow})"` : ''}${style ? ` style="${style}"` : ''}/>`;
  // box with centred lines of text; the first line is bold
  const B = (x, y, w, h, cls, lines) => {
    const n = lines.length, lh = 16, y0 = y + h / 2 - (n - 1) * lh / 2 + 4.5;
    return R(x, y, w, h, cls) + lines.map((s, i) => T(x + w / 2, y0 + i * lh, s, i === 0 ? 'tb' : 'tm', 'middle')).join('');
  };
  // leader label: thin line from a point of the drawing to the text
  const lab = (x1, y1, x2, y2, s, anchor, cls) => L(x1, y1, x2, y2, 'lm') + T(x2 + (anchor === 'end' ? -3 : anchor === 'middle' ? 0 : 3), y2 + (anchor === 'middle' ? (y2 >= y1 ? 13 : -4) : 4), s, cls || 't', anchor || 'start');
  // numbered marker for crowded drawings (explain the numbers in a legend under the picture)
  const num = (x, y, n) => C(x, y, 8, 'bxw') + T(x, y + 4, String(n), 'tb', 'middle');
  // deterministic pseudo-random numbers (scattered dots look the same on every load)
  const rng = seed => () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };

  VO.svg = { esc, head, T, R, C, E, L, P, B, lab, num, rng };

})();
