const ns = 'http://www.w3.org/2000/svg';
function node(tag, attrs, txt) {
  const n = document.createElementNS(ns, tag);
  for (const k in attrs) n.setAttribute(k, attrs[k]);
  if (txt) n.textContent = txt;
  return n;
}
export function buildSystem(host) {
  const svg = node('svg', { viewBox: '0 0 1000 540', role: 'group', 'aria-label': '太阳系轨道示意，选择天体进入近观' });
  host.append(svg);
  const bodies = [
    ['mercury', '水星', '#adacaa', 45, 3.65, 4],
    ['venus', '金星', '#e3b675', 77, 5.4, 6],
    ['earth', '地球', '#71abd9', 111, 0.52, 7],
    ['mars', '火星', '#d08163', 147, 2.55, 5],
    ['jupiter', '木星', '#dbaf90', 211, 3.58, 14],
    ['saturn', '土星', '#e7c89a', 281, 0.68, 12],
    ['uranus', '天王星', '#a0d6dc', 353, 4.32, 8],
    ['neptune', '海王星', '#677fe4', 433, 5.91, 8]
  ];
  const defs = node('defs', {});
  svg.append(defs);
  for (const [id, color] of [['sun', '#ffd982'], ['moon', '#d6d4cf'], ...bodies.map(d => [d[0], d[2]])]) {
    const grad = node('radialGradient', { id: 'g' + id, cx: '.32', cy: '.29', r: '.78' });
    for (const [o, c] of [['0', '#fff1d6'], ['.34', color], ['1', id === 'sun' ? '#e47e38' : '#19222d']]) {
      grad.append(node('stop', { offset: o, 'stop-color': c }));
    }
    defs.append(grad);
  }
  const cx = 500, cy = 275;
  for (const [id, n, color, r] of bodies) {
    svg.append(node('ellipse', { cx, cy, rx: r, ry: r * 0.48, fill: 'none', stroke: '#354251', 'stroke-width': 1 }));
  }
  function dot(id, label, x, y, size, dy) {
    const a = node('a', { href: '#' + id, 'aria-label': '近观' + label });
    a.append(node('circle', { cx: x, cy: y, r: Math.max(18, size + 8), fill: 'transparent' }), node('circle', { cx: x, cy: y, r: size, fill: 'url(#g' + id + ')' }));
    if (id === 'saturn') {
      a.append(node('ellipse', { cx: x, cy: y, rx: 22, ry: 4, fill: 'none', stroke: '#c2a77c', 'stroke-width': 2, transform: 'rotate(-15 ' + x + ' ' + y + ')' }));
    }
    a.append(node('text', { x: x + (id === 'sun' ? 0 : 8), y: y + (dy ?? size + 18), fill: '#dcd8d2', 'text-anchor': 'middle', 'font-size': 14 }, label));
    svg.append(a);
  }
  dot('sun', '太阳', cx, cy, 20);
  for (const [id, n, color, r, t, size] of bodies) {
    const px = cx + Math.cos(t) * r, py = cy + Math.sin(t) * r * 0.48;
    dot(id, n, px, py, size);
    if (id === 'earth') {
      dot('moon', '月球', px + 22, py - 15, 3.5, -10);
    }
  }
}
