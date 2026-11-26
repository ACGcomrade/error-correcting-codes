(() => {
  'use strict';

  const palette = ['#567f9a', '#bb805f', '#789679', '#9482a6', '#ae7780', '#5c9792'];
  const ink = '#505a57';
  const tau = Math.PI * 2;
  const f = value => Number(value.toFixed(3));
  const path = (d, color, width = 1.5, extra = '') =>
    `<path d="${d}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round" ${extra}/>`;
  const label = (x, y, value, anchor = 'middle') =>
    `<text x="${x}" y="${y}" text-anchor="${anchor}" font-family="Arial, sans-serif" font-size="13" fill="${ink}">${value}</text>`;

  // Orientation is part of the center's visual identity. Shape distortions
  // illustrate received words; they do not prescribe the decoding metric.
  function polygon(c, x, y, radius, seed = 0, deformation = 0) {
    return Array.from({length: c.sides}, (_, i) => {
      const a = -Math.PI / 2 + c.angle + i * tau / c.sides;
      const r = radius * (1 + deformation * Math.sin(seed * 1.71 + i * 2.63));
      const skew = deformation * .34 * Math.cos(seed * 2.11 + i * 1.77);
      return `${f(x + Math.cos(a + skew) * r)},${f(y + Math.sin(a + skew) * r)}`;
    }).join(' ');
  }

  function glyph(c, p, {regular = false, radius = 6, seed = 1, deformation = .37, opacity = 1} = {}) {
    const points = polygon(c, p.x, p.y, radius, seed, regular ? 0 : deformation);
    return `<g class="${regular ? 'codeword' : 'received-word'}" opacity="${opacity}">` +
      (regular ? `<polygon points="${points}" fill="var(--stage)" stroke="var(--stage)" stroke-width="5" stroke-linejoin="round"/>` : '') +
      `<polygon points="${points}" fill="${regular ? c.color : 'none'}" stroke="${regular ? c.color : ink}" stroke-width="${regular ? 1.5 : 1.25}" stroke-linejoin="round"/></g>`;
  }

  const region = c => `<ellipse class="correction-region" cx="${c.x}" cy="${c.y}" rx="${c.rx}" ry="${c.ry}" fill="${c.color}" fill-opacity=".14" stroke="${c.color}" stroke-opacity=".56" stroke-width="1.3"/>`;
  const center = (c, radius = 11) => glyph(c, c, {regular: true, radius});
  const inside = (p, c, margin = 0) => ((p.x-c.x)/(c.rx-margin))**2 + ((p.y-c.y)/(c.ry-margin))**2 < 1;

  function samples(c, index = 0) {
    const points = [];
    for (const [count, rx, ry, offset] of [[10, .77, .72, .15], [6, .43, .42, .45]]) {
      for (let i = 0; i < count; i++) {
        const a = i * tau / count + offset;
        points.push({x: c.x + c.rx * rx * Math.cos(a), y: c.y + c.ry * ry * Math.sin(a), seed: 1 + index * 19 + points.length});
      }
    }
    return points;
  }

  const field = Array.from({length: 12}, (_, i) => {
    const row = Math.floor(i / 4), col = i % 4, sides = 3 + col;
    return {x: 66 + col * 156, y: 50 + row * 130, rx: 73, ry: 60,
      sides, angle: (sides === 4 ? Math.PI / 4 : 0) + (row - 1) * .18,
      color: palette[(col + row * 2 + 3) % palette.length]};
  });

  function arrow(p, c, {short = false, uncertain = false, start = 9, stop = 26} = {}) {
    const dx = c.x-p.x, dy = c.y-p.y, distance = Math.hypot(dx,dy);
    const ux = dx/distance, uy = dy/distance;
    const end = short ? Math.min(start + 10, distance - 15) : distance - stop;
    if (end <= start + 1) return '';
    const sx = p.x + ux*start, sy = p.y + uy*start;
    const ex = p.x + ux*end, ey = p.y + uy*end;
    const head = short ? 3 : 6, half = short ? 1.8 : 3;
    return `<g class="return-path" opacity="${short ? .68 : 1}">` +
      path(`M${f(sx)},${f(sy)}L${f(ex)},${f(ey)}`, c.color, short ? 1 : 1.8,
        uncertain ? 'stroke-dasharray="4 3"' : '') +
      path(`M${f(ex-ux*head-uy*half)},${f(ey-uy*head+ux*half)}L${f(ex)},${f(ey)}L${f(ex-ux*head+uy*half)},${f(ey-uy*head-ux*half)}`, c.color, short ? 1 : 1.8) + '</g>';
  }

  function denseField(returning = false) {
    return field.map(region).join('') + field.map((c, index) => {
      const points = samples(c, index);
      return (returning ? points.map(p => arrow(p, c, {short: true, start: 8})).join('') : '') +
        points.map(p => glyph(c, p, {radius: 5.5, seed: p.seed, deformation: returning ? .23 : .4, opacity: .87})).join('') + center(c);
    }).join('');
  }

  function introduction() {
    const c = {x: 300, y: 176, rx: 132, ry: 132, sides: 4, angle: Math.PI/4, color: palette[0]};
    const points = samples(c).filter(p => Math.hypot(p.x-c.x,p.y-c.y) > 70);
    const example = points[points.length - 1];
    return region(c) + points.map(p => glyph(c, p, {radius: 11, seed: p.seed, deformation: .4})).join('') +
      center(c, 24) + label(300, 222, 'Valid codeword') + label(300, 336, 'Correction region') +
      path(`M${f(example.x+15)},${f(example.y)}L451,124`, '#8d9691', 1) + label(460, 127, 'Received word', 'start');
  }

  const overlapping = [
    {x: 215, y: 182, rx: 98, ry: 98, color: palette[0], sides: 4, angle: Math.PI/4},
    {x: 355, y: 182, rx: 98, ry: 98, color: palette[1], sides: 4, angle: 0}
  ];
  const shared = {x: 276, y: 202};
  const sharedSymbol = {sides: 4, angle: Math.PI/8};

  function overlapScene({zoom = false, crop = false, candidates = false} = {}) {
    const background = overlapping.map((c, index) => samples(c, index)
      .filter(p => !inside(p, overlapping[1-index], -15))
      .map(p => glyph(c, p, {radius: 7, seed: p.seed, opacity: zoom ? .22 : .45})).join('')).join('');
    const content = overlapping.map(region).join('') + background +
      (candidates ? overlapping.map(c => arrow(shared, c, {uncertain: true, start: 18})).join('') : '') +
      overlapping.map(c => center(c, 20)).join('') +
      glyph(sharedSymbol, shared, {radius: 13, seed: 2.2, deformation: .23});
    return `<g${zoom ? ' transform="translate(300 180) scale(1.62) translate(-285 -182)"' : ''}>${content}</g>` +
      (crop ? '<rect x="173" y="110" width="224" height="144" rx="8" fill="none" stroke="#8d9691" stroke-width="1.2" stroke-dasharray="5 6"/>' : '');
  }

  // Validate membership and density for this schematic before rendering.
  if (field.length !== 12 || field.some((c, i) => samples(c,i).length !== 16 || samples(c,i).some(p => !inside(p,c,8))) ||
      field.some((c, i) => field.slice(i+1).some(d => Math.abs(c.x-d.x) < c.rx+d.rx && Math.abs(c.y-d.y) < c.ry+d.ry)) ||
      !overlapping.every(c => inside(shared,c,15))) {
    throw new Error('Storyboard region geometry does not match its intended membership.');
  }

  const frames = [
    {
      title: 'A codeword and its correction region', kind: 'opening',
      caption: 'A regular center represents a valid codeword. Deformed shapes represent possible received words.',
      description: 'A large regular blue square is surrounded by many distorted quadrilaterals inside one pale blue correction region. Three labels identify the valid codeword, a received word, and the correction region.',
      note: 'Introduce the regular shape, its correction region, and the surrounding deformations. Show the three identifying labels only in this opening shot, then fade them out.',
      draw: introduction
    },
    {
      title: 'Many codewords, many regions', kind: 'wide',
      caption: 'Many valid codewords, each with its own region and many possible received words.',
      description: 'Twelve colored regions fill the frame, with some boundaries cropped by its edges. Each region contains one regular polygon center and sixteen different deformed shapes. Thin gaps separate the regions.',
      note: 'Pull back to a broad field, continuing beyond the frame. Show twelve regions and 192 deformed words. Center shapes vary by polygon and orientation; small gaps keep their correction regions disjoint. The opening region is one member of this larger design.',
      draw: () => denseField()
    },
    {
      title: 'Many received words return to their centers', kind: 'wide',
      caption: 'Within every region, many different deformations map to the same regular codeword.',
      description: 'The same dense field remains full of deformed shapes. Short inward arrows show many simultaneous returns toward each regular center, without long paths crossing the whole region.',
      note: 'Animate groups of deformed shapes moving inward and becoming the regular center shape. Stagger the groups slightly so the field remains populated while many returns happen together. Keep all centers fixed. The still uses short direction arrows rather than a web of long lines.',
      draw: () => denseField(true)
    },
    {
      title: 'When regions overlap',
      caption: 'One deformed shape can belong to two correction regions.',
      description: 'Two overlapping regions have regular square centers with different orientations. The same neutral irregular quadrilateral lies in their overlap. A dashed camera frame marks the shared area.',
      note: 'Switch to an overlapping configuration before zooming. Use an upright square and a rotated square as the two centers, so vertex count does not reveal the source. One neutral deformed quadrilateral is shared by both regions.',
      draw: () => overlapScene({crop: true})
    },
    {
      title: 'Look closer',
      caption: 'One observation; two compatible codewords.',
      description: 'The same overlap is enlarged. Both regular squares and the single irregular quadrilateral remain visible. Other received shapes fade into the background.',
      note: 'Zoom the existing geometry uniformly and fade away the camera frame. Subdue unrelated deformations to focus on one shared received word. Zooming changes neither membership nor overlap.',
      draw: () => overlapScene({zoom: true})
    },
    {
      title: 'Two possible codewords',
      caption: 'The deformed shape cannot tell us which original codeword was sent.',
      description: 'Two equally emphasized dashed paths lead from one neutral irregular quadrilateral to the two regular squares. No restoration is chosen.',
      note: 'Reveal both candidate mappings together. Keep the deformed shape neutral and motionless: do not split it or choose whichever regular shape looks more similar.',
      draw: () => overlapScene({zoom: true, candidates: true})
    },
    {
      title: 'Disjoint regions, unique recovery',
      caption: 'Every received word in the assumed error range must belong to just one correction region.',
      description: 'The dense field of twelve separated regions returns. Many deformed shapes again have exactly one regular center to return to.',
      note: 'Return to the broad, separated design and its many simultaneous recoveries. This recalls the design condition; it does not resolve the earlier ambiguous observation.',
      draw: () => denseField(true)
    }
  ];

  document.getElementById('frames').innerHTML = frames.map((f, i) =>
    `<article class="frame${f.kind ? ` frame--${f.kind}` : ''}" aria-labelledby="frame-${i+1}"><div class="stage"><div class="frame-heading"><span class="frame-number">${String(i+1).padStart(2, '0')}</span><h2 id="frame-${i+1}">${f.title}</h2></div><svg viewBox="0 0 600 360" role="img" aria-labelledby="svg-title-${i+1} svg-desc-${i+1}"><title id="svg-title-${i+1}">${f.title}</title><desc id="svg-desc-${i+1}">${f.description}</desc>${f.draw()}</svg></div><p class="caption">${f.caption}</p></article>`
  ).join('');
  document.getElementById('motion-notes').innerHTML = frames.map(f => `<li><strong>${f.title}.</strong> ${f.note}</li>`).join('');
})();
