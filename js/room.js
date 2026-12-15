/* PORT 22 — pièce en SVG, éléments interactifs et animation de la porte. */
(function () {
  'use strict';

  const PORT22 = (window.PORT22 = window.PORT22 || {});

  const ICONS = {
    search: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><circle cx="10.8" cy="10.8" r="6.3"/><path d="m15.5 15.5 4.7 4.7M8.3 10.8h5M10.8 8.3v5"/></svg>',
    check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="m5 12.5 4.2 4.2L19 7"/></svg>',
    note: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M6 3h9l3 3v15H6z"/><path d="M15 3v3h3M9 11h6M9 15h6"/></svg>',
    session: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 20h8M12 16v4"/></svg>',
    usb: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M12 21V6M12 3v3"/><circle cx="12" cy="3.5" r="1.5"/><path d="m7 11 5-4 5 4M8 15l4-3 4 3"/><circle cx="7" cy="12" r="1.5"/><rect x="14.5" y="13.5" width="3" height="3"/></svg>',
    server: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><rect x="4" y="3" width="16" height="7" rx="2"/><rect x="4" y="14" width="16" height="7" rx="2"/><path d="M8 6.5h.01M8 17.5h.01M12 6.5h5M12 17.5h5"/></svg>',
    board: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><rect x="3" y="4" width="18" height="13" rx="2"/><path d="M8 21h8M12 17v4M7 9h10M7 12.5h6"/></svg>',
    terminal: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><rect x="3" y="4" width="18" height="16" rx="2.5"/><path d="m7 9 3 3-3 3M12.5 15H17"/></svg>',
    door: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M5 21h14M7 21V4a1 1 0 0 1 1-1h8a1 1 0 0 1 1 1v17"/><circle cx="14.5" cy="12" r="1"/><path d="M10 21v-2"/></svg>'
  };

  const FLAW_ICON_BY_ID = {
    postit: 'note',
    session: 'session',
    usb: 'usb',
    rack: 'server',
    whiteboard: 'board'
  };

  let roomEl = null;
  let stageEl = null;
  let dockEl = null;
  let dataRef = null;
  let handlersRef = {};

  function escapeHtml(value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, function (char) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char];
    });
  }

  function icon(name) {
    return ICONS[name] || '';
  }

  /* ------------------------------------------------------------------ */
  /* Génération du décor SVG                                             */
  /* ------------------------------------------------------------------ */
  function led(x, y, color, delay, duration) {
    return '<circle class="rack-led rack-led--' + color + '" cx="' + x + '" cy="' + y + '" r="2.1" style="animation-delay:-' + delay.toFixed(2) + 's;animation-duration:' + duration.toFixed(2) + 's"/>';
  }

  function closedRack(x, top, height, code, seed) {
    const w = 88;
    const colors = ['green', 'cyan', 'amber', 'green', 'green', 'cyan'];
    let units = '';
    for (let i = 0; i < 6; i += 1) {
      const uy = top + 44 + i * 63;
      const c1 = colors[(i + seed) % colors.length];
      const c2 = colors[(i + seed + 2) % colors.length];
      units +=
        '<g>' +
          '<rect x="' + (x + 12) + '" y="' + uy + '" width="64" height="56" rx="3" fill="#0b1925" stroke="#214157"/>' +
          '<path d="M' + (x + 18) + ' ' + (uy + 15) + 'h22M' + (x + 18) + ' ' + (uy + 23) + 'h22M' + (x + 18) + ' ' + (uy + 31) + 'h22M' + (x + 18) + ' ' + (uy + 39) + 'h16" stroke="#3a627b" stroke-width="1.6" stroke-linecap="round" opacity=".65"/>' +
          led(x + 55, uy + 17, c1, (i * 0.9 + seed * 1.3) % 3.2, 1.9 + (i % 3) * 0.5) +
          led(x + 62, uy + 17, c2, (i * 1.4 + seed) % 2.6, 2.3 + (i % 2) * 0.6) +
          '<circle cx="' + (x + 69) + '" cy="' + (uy + 17) + '" r="2.1" fill="#27465b"/>' +
          '<rect x="' + (x + 55) + '" y="' + (uy + 36) + '" width="14" height="3.4" rx="1.7" fill="#07141f" stroke="#28506a" stroke-width=".8"/>' +
          '<circle cx="' + (x + 57.6) + '" cy="' + (uy + 37.7) + '" r=".9" fill="#3cf2b0" opacity=".85"/>' +
        '</g>';
    }
    return (
      '<g>' +
        '<rect x="' + (x - 4) + '" y="' + (top + 12) + '" width="' + (w + 8) + '" height="' + (height + 2) + '" rx="10" fill="#000" opacity=".38" filter="url(#glowSoft)"/>' +
        '<rect x="' + x + '" y="' + top + '" width="' + w + '" height="' + height + '" rx="7" fill="url(#rackGrad)" stroke="#345970" stroke-width="2"/>' +
        '<rect x="' + (x + 5) + '" y="' + (top + 7) + '" width="78" height="20" rx="4" fill="#0b1b29" stroke="#2a4b61"/>' +
        '<text x="' + (x + w / 2) + '" y="' + (top + 21) + '" text-anchor="middle" class="svg-mono" font-size="9" font-weight="700" letter-spacing="1.8" fill="#89b6cf">' + code + '</text>' +
        '<rect x="' + (x + 6) + '" y="' + (top + 34) + '" width="76" height="' + (height - 62) + '" rx="4" fill="url(#rackDoorGrad)" stroke="#365c74" stroke-width="1.5"/>' +
        units +
        '<rect x="' + (x + 6) + '" y="' + (top + 34) + '" width="76" height="' + (height - 62) + '" rx="4" fill="url(#meshPattern)" opacity=".5"/>' +
        '<rect x="' + (x + 75) + '" y="' + (top + 196) + '" width="5" height="48" rx="2.5" fill="#719fba"/>' +
        '<circle cx="' + (x + 77.5) + '" cy="' + (top + 262) + '" r="3.1" fill="#39e2ff" opacity=".85"/>' +
        led(x + 74, top + 17, 'green', 0.4 + seed * 0.4, 3.4) +
      '</g>'
    );
  }

  function openRack(x, top, height, code) {
    const w = 88;
    const bottom = top + height;
    const colors = ['green', 'cyan', 'amber', 'green', 'cyan', 'green', 'amber'];
    let units = '';
    for (let i = 0; i < 7; i += 1) {
      const uy = top + 44 + i * 55;
      units +=
        '<g>' +
          '<rect x="' + (x + 11) + '" y="' + uy + '" width="66" height="48" rx="3" fill="#0f2638" stroke="#2c5871"/>' +
          '<path d="M' + (x + 17) + ' ' + (uy + 13) + 'h22M' + (x + 17) + ' ' + (uy + 20) + 'h22M' + (x + 17) + ' ' + (uy + 27) + 'h17" stroke="#4d7e9b" stroke-width="1.5" stroke-linecap="round" opacity=".7"/>' +
          '<rect x="' + (x + 49) + '" y="' + (uy + 9) + '" width="22" height="13" rx="2" fill="#07141f" stroke="#2d5a74" stroke-width=".8"/>' +
          led(x + 54, uy + 15, colors[i % colors.length], i * 0.7, 1.5 + (i % 3) * 0.45) +
          led(x + 61, uy + 15, i % 2 ? 'amber' : 'green', i * 1.1 + 0.5, 2.1 + (i % 2) * 0.6) +
          '<circle cx="' + (x + 67) + '" cy="' + (uy + 15) + '" r="1.7" fill="#1e4158"/>' +
          '<rect x="' + (x + 49) + '" y="' + (uy + 30) + '" width="21" height="4" rx="2" fill="#07141f" stroke="#356781" stroke-width=".8"/>' +
          '<circle cx="' + (x + 52) + '" cy="' + (uy + 32) + '" r="1" fill="#3cf2b0"/>' +
        '</g>';
    }
    return (
      '<g>' +
        '<rect x="' + (x - 4) + '" y="' + (top + 12) + '" width="' + (w + 68) + '" height="' + (height + 12) + '" rx="12" fill="#000" opacity=".4" filter="url(#glowSoft)"/>' +
        '<rect x="' + x + '" y="' + top + '" width="' + w + '" height="' + height + '" rx="7" fill="url(#rackGrad)" stroke="#3e6982" stroke-width="2"/>' +
        '<rect x="' + (x + 5) + '" y="' + (top + 7) + '" width="78" height="20" rx="4" fill="#1a1f20" stroke="#c7983a" stroke-opacity=".65"/>' +
        '<text x="' + (x + 42) + '" y="' + (top + 21) + '" text-anchor="middle" class="svg-mono" font-size="9" font-weight="700" letter-spacing="1.8" fill="#ffd071">BAIE C</text>' +
        '<circle class="rack-warning" cx="' + (x + 75) + '" cy="' + (top + 17) + '" r="3.2" fill="#ffc857"/>' +
        '<rect x="' + (x + 6) + '" y="' + (top + 32) + '" width="76" height="' + (height - 56) + '" rx="4" fill="url(#rackInnerGrad)" stroke="#3b6882" stroke-width="1.5"/>' +
        '<rect x="' + (x + 7) + '" y="' + (top + 35) + '" width="74" height="' + (height - 62) + '" rx="3" fill="none" stroke="#ffc857" stroke-opacity=".16" stroke-width="5"/>' +
        units +
        '<path d="M' + (x + 17) + ' ' + (bottom - 34) + 'c8 12 16-8 24 1s13 7 20-3" fill="none" stroke="#39e2ff" stroke-width="2.2" opacity=".7"/>' +
        '<path d="M' + (x + 20) + ' ' + (bottom - 27) + 'c10 6 18-10 29-1" fill="none" stroke="#ffc857" stroke-width="1.8" opacity=".65"/>' +
        /* Porte battante ouverte, dessinée en perspective vers l'avant droit. */
        '<polygon points="' + (x + w - 2) + ',' + (top + 10) + ' ' + (x + w + 58) + ',' + (top + 42) + ' ' + (x + w + 58) + ',' + (bottom + 12) + ' ' + (x + w - 2) + ',' + (bottom - 2) + '" fill="url(#rackDoorGrad)" stroke="#4d7b97" stroke-width="2"/>' +
        '<polygon points="' + (x + w + 4) + ',' + (top + 26) + ' ' + (x + w + 52) + ',' + (top + 50) + ' ' + (x + w + 52) + ',' + (bottom) + ' ' + (x + w + 4) + ',' + (bottom - 16) + '" fill="#0c1f2e" stroke="#385f78" stroke-width="1.2"/>' +
        '<polygon points="' + (x + w + 4) + ',' + (top + 26) + ' ' + (x + w + 52) + ',' + (top + 50) + ' ' + (x + w + 52) + ',' + (bottom) + ' ' + (x + w + 4) + ',' + (bottom - 16) + '" fill="url(#meshPattern)" opacity=".55"/>' +
        '<rect x="' + (x + w + 44) + '" y="' + (top + 214) + '" width="6" height="50" rx="3" fill="#7aa8c2"/>' +
        '<circle cx="' + (x + w + 47) + '" cy="' + (top + 282) + '" r="3" fill="#39e2ff"/>' +
        '<circle cx="' + (x + w - 2) + '" cy="' + (top + 26) + '" r="3.4" fill="#577f98"/>' +
        '<circle cx="' + (x + w - 2) + '" cy="' + (bottom - 28) + '" r="3.4" fill="#577f98"/>' +
      '</g>'
    );
  }

  function keypadKeys() {
    const labels = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '*', '0', '#'];
    let out = '';
    labels.forEach(function (label, index) {
      const col = index % 3;
      const row = Math.floor(index / 3);
      const x = 1125 + col * 12.5;
      const y = 351 + row * 13;
      out +=
        '<rect x="' + x + '" y="' + y + '" width="9" height="9" rx="2" fill="#1a364a" stroke="#345c75" stroke-width=".8"/>' +
        '<text x="' + (x + 4.5) + '" y="' + (y + 6.3) + '" text-anchor="middle" class="svg-mono" font-size="4.7" fill="#a7cadd">' + label + '</text>';
    });
    return out;
  }

  function buildSvg() {
    const racksClosed =
      closedRack(42, 134, 458, 'A-01', 0) +
      closedRack(142, 134, 458, 'A-02', 2);
    const rackOpen = openRack(242, 134, 458, 'BAIE C');

    return (
      '<svg class="room__svg" viewBox="0 0 1200 760" preserveAspectRatio="xMidYMid meet" role="img" aria-label="Salle serveur de NovaLogis la nuit : baies de serveurs, bureau avec ordinateur, tableau blanc et porte blindée.">' +
        '<defs>' +
          '<linearGradient id="wallGrad" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#06131f"/><stop offset=".55" stop-color="#0a2233"/><stop offset="1" stop-color="#071521"/></linearGradient>' +
          '<linearGradient id="floorGrad" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#081a27"/><stop offset="1" stop-color="#02070d"/></linearGradient>' +
          '<linearGradient id="floorShade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".5"/></linearGradient>' +
          '<linearGradient id="tubeGrad" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#39e2ff"/><stop offset=".5" stop-color="#d9fbff"/><stop offset="1" stop-color="#39e2ff"/></linearGradient>' +
          '<radialGradient id="haloCyan" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#39e2ff" stop-opacity=".4"/><stop offset="1" stop-color="#39e2ff" stop-opacity="0"/></radialGradient>' +
          '<radialGradient id="haloGreen" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#3cf2b0" stop-opacity=".32"/><stop offset="1" stop-color="#3cf2b0" stop-opacity="0"/></radialGradient>' +
          '<linearGradient id="coneGrad" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#a8ecff" stop-opacity=".22"/><stop offset="1" stop-color="#a8ecff" stop-opacity="0"/></linearGradient>' +
          '<radialGradient id="poolGrad" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#49e5ff" stop-opacity=".22"/><stop offset="1" stop-color="#49e5ff" stop-opacity="0"/></radialGradient>' +
          '<linearGradient id="rackGrad" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#1a3245"/><stop offset=".5" stop-color="#102434"/><stop offset="1" stop-color="#081622"/></linearGradient>' +
          '<linearGradient id="rackDoorGrad" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#1b3649"/><stop offset="1" stop-color="#0c1e2c"/></linearGradient>' +
          '<linearGradient id="rackInnerGrad" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#030c14"/><stop offset="1" stop-color="#081925"/></linearGradient>' +
          '<linearGradient id="boardGrad" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#edf6f2"/><stop offset=".55" stop-color="#d8e9e6"/><stop offset="1" stop-color="#bcd3d2"/></linearGradient>' +
          '<linearGradient id="screenGrad" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#0a2238"/><stop offset=".55" stop-color="#0e3f5c"/><stop offset="1" stop-color="#0a2940"/></linearGradient>' +
          '<linearGradient id="deskGrad" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2b4559"/><stop offset="1" stop-color="#1b3143"/></linearGradient>' +
          '<linearGradient id="towerGrad" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#1b3447"/><stop offset="1" stop-color="#0a1a27"/></linearGradient>' +
          '<linearGradient id="doorGrad" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#2b4a5f"/><stop offset=".48" stop-color="#152f41"/><stop offset="1" stop-color="#1f3c51"/></linearGradient>' +
          '<linearGradient id="glassGrad" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#0a1c2b"/><stop offset=".5" stop-color="#1e4a64"/><stop offset="1" stop-color="#07131e"/></linearGradient>' +
          '<linearGradient id="exitGrad" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset=".4" stop-color="#8fffd6"/><stop offset="1" stop-color="#1bc592"/></linearGradient>' +
          '<linearGradient id="keypadGrad" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#1a3447"/><stop offset="1" stop-color="#0b1a27"/></linearGradient>' +
          '<radialGradient id="vignette" cx=".5" cy=".48" r=".76"><stop offset=".55" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".55"/></radialGradient>' +
          '<pattern id="meshPattern" width="10" height="10" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r="1.1" fill="#7ac6e6" opacity=".35"/><circle cx="7" cy="7" r="1.1" fill="#7ac6e6" opacity=".24"/></pattern>' +
          '<pattern id="hazardPattern" width="14" height="14" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="14" height="14" fill="#e8bb49"/><rect width="7" height="14" fill="#12202b"/></pattern>' +
          '<filter id="glowCyan" x="-60%" y="-120%" width="220%" height="340%"><feGaussianBlur stdDeviation="4.5" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>' +
          '<filter id="glowGreen" x="-80%" y="-80%" width="260%" height="260%"><feGaussianBlur stdDeviation="3.2" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>' +
          '<filter id="glowSoft" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="9"/></filter>' +
          '<clipPath id="floorClip"><rect x="0" y="592" width="1200" height="168"/></clipPath>' +
          '<clipPath id="screenClip"><rect x="555" y="301" width="160" height="110" rx="2"/></clipPath>' +
        '</defs>' +

        /* Mur et plafond */
        '<rect width="1200" height="760" fill="#040b13"/>' +
        '<rect width="1200" height="592" fill="url(#wallGrad)"/>' +
        '<ellipse cx="590" cy="48" rx="530" ry="270" fill="url(#haloCyan)"/>' +
        '<ellipse cx="1040" cy="74" rx="280" ry="210" fill="url(#haloGreen)" opacity=".8"/>' +
        '<g stroke="#7fb4cf" stroke-opacity=".09" fill="none" stroke-width="1.2">' +
          '<path d="M0 96H1200M0 426H1200M372 96V134M698 96V118M868 96V126M868 590H1200"/>' +
        '</g>' +
        '<g fill="#8fbdd6" opacity=".25">' +
          '<circle cx="372" cy="360" r="2"/><circle cx="372" cy="560" r="2"/><circle cx="106" cy="426" r="2"/><circle cx="852" cy="426" r="2"/>' +
        '</g>' +
        '<rect x="0" y="0" width="1200" height="64" fill="#030a12"/>' +
        '<path d="M0 64H1200" stroke="#1d3b4e" stroke-width="1.5"/>' +
        '<g class="ceiling-neon">' +
          '<rect x="70" y="21" width="310" height="11" rx="5.5" fill="url(#tubeGrad)" filter="url(#glowCyan)"/>' +
          '<rect x="72" y="23" width="306" height="7" rx="3.5" fill="#e4fcff" opacity=".85"/>' +
          '<rect x="440" y="21" width="286" height="11" rx="5.5" fill="url(#tubeGrad)" filter="url(#glowCyan)"/>' +
          '<rect x="442" y="23" width="282" height="7" rx="3.5" fill="#e4fcff" opacity=".85"/>' +
          '<rect x="790" y="21" width="322" height="11" rx="5.5" fill="url(#tubeGrad)" filter="url(#glowCyan)"/>' +
          '<rect x="792" y="23" width="318" height="7" rx="3.5" fill="#e4fcff" opacity=".85"/>' +
          '<rect x="44" y="34" width="8" height="16" rx="2" fill="#122838"/><rect x="398" y="34" width="8" height="16" rx="2" fill="#122838"/>' +
          '<rect x="412" y="34" width="8" height="16" rx="2" fill="#122838"/><rect x="748" y="34" width="8" height="16" rx="2" fill="#122838"/>' +
          '<rect x="760" y="34" width="8" height="16" rx="2" fill="#122838"/><rect x="1112" y="34" width="8" height="16" rx="2" fill="#122838"/>' +
        '</g>' +

        /* Sol */
        '<rect x="0" y="592" width="1200" height="168" fill="url(#floorGrad)"/>' +
        '<g clip-path="url(#floorClip)">' +
          '<g stroke="#2a5a76" stroke-opacity=".34" fill="none" stroke-width="1.2">' +
            '<path d="M0 616H1200M0 648H1200M0 692H1200M0 746H1200"/>' +
            '<path d="M-390 760 0 592M-142 760 150 592M105 760 300 592M353 760 450 592M600 760V592M848 760 750 592M1095 760 900 592M1343 760 1050 592M1590 760 1200 592"/>' +
          '</g>' +
          '<ellipse cx="176" cy="632" rx="180" ry="26" fill="url(#poolGrad)"/>' +
          '<ellipse cx="610" cy="634" rx="200" ry="26" fill="url(#poolGrad)" opacity=".7"/>' +
          '<ellipse cx="1008" cy="632" rx="112" ry="20" fill="#3cf2b0" opacity=".1"/>' +
          /* Câbles au sol */
          '<g fill="none" stroke-linecap="round">' +
            '<path d="M770 594c-36 34-118 22-190 28s-164 16-228-8" stroke="#164f66" stroke-width="5"/>' +
            '<path d="M770 594c-36 34-118 22-190 28s-164 16-228-8" class="cable-pulse" stroke="#37d9f5" stroke-width="1.8" stroke-dasharray="4 22" opacity=".85"/>' +
            '<path d="M872 598c26 26 72 28 118 12s32-8 44-6" stroke="#4a3c1d" stroke-width="4.5"/>' +
            '<path d="M878 598c24 23 68 25 112 10" class="cable-pulse" stroke="#ffc857" stroke-width="1.6" stroke-dasharray="3 18" opacity=".75"/>' +
          '</g>' +
          '<polygon points="930,606 1096,606 1112,628 910,628" fill="url(#hazardPattern)" opacity=".28"/>' +
          '<rect x="0" y="592" width="1200" height="168" fill="url(#floorShade)"/>' +
        '</g>' +
        '<path d="M0 592H1200" stroke="#2d5167" stroke-width="2"/>' +

        /* Cônes de lumière des néons */
        '<g class="light-cones">' +
          '<polygon points="74,34 380,34 500,592 6,592" fill="url(#coneGrad)" opacity=".55"/>' +
          '<polygon points="442,34 724,34 862,592 372,592" fill="url(#coneGrad)" opacity=".42"/>' +
          '<polygon points="792,34 1112,34 1168,600 704,600" fill="url(#coneGrad)" opacity=".4"/>' +
        '</g>' +

        /* Chemin de câbles et départs */
        '<rect x="22" y="66" width="862" height="16" rx="4" fill="#0a1925" stroke="#29475b"/>' +
        '<g fill="none" stroke-linecap="round">' +
          '<path d="M26 72H880" stroke="#31d8ff" stroke-width="2.4" opacity=".55"/>' +
          '<path d="M26 76H880" stroke="#3cf2b0" stroke-width="2" opacity=".42"/>' +
          '<path d="M26 79H880" stroke="#ffc857" stroke-width="1.8" opacity=".4"/>' +
          '<path d="M68 82c0 22 16 28 18 52" stroke="#39e2ff" stroke-width="3.2" opacity=".65"/>' +
          '<path d="M146 82c0 22 22 30 24 52" stroke="#3cf2b0" stroke-width="2.8" opacity=".55"/>' +
          '<path d="M218 82c24 18 52 30 68 58" stroke="#ffc857" stroke-width="3" opacity=".55"/>' +
          '<path d="M760 82c0 64-32 152-12 262" stroke="#ffc857" stroke-width="2.6" opacity=".5"/>' +
          '<path d="M778 82c6 58 16 150 4 264" stroke="#39e2ff" stroke-width="2.2" opacity=".45"/>' +
        '</g>' +
        '<text x="44" y="112" class="svg-mono" font-size="10" letter-spacing="2.4" fill="#6f9bb4" opacity=".8">NOVA·LOGIS / SALLE B-02</text>' +

        /* Goulotte murale près de la porte */
        '<rect x="878" y="96" width="14" height="496" rx="3" fill="#0b1c2a" stroke="#2b4c62"/>' +
        '<path d="M885 96V592" stroke="#39e2ff" stroke-width="1.6" stroke-dasharray="3 8" opacity=".45"/>' +
        '<rect x="874" y="206" width="22" height="26" rx="4" fill="#122839" stroke="#355b73"/>' +
        '<circle cx="885" cy="219" r="2.4" fill="#3cf2b0"/>' +
        '<rect x="874" y="438" width="22" height="30" rx="4" fill="#122839" stroke="#355b73"/>' +
        '<circle cx="885" cy="448" r="2.2" fill="#39e2ff"/><circle cx="885" cy="458" r="2.2" fill="#ffc857"/>' +

        /* Baies serveur */
        racksClosed +
        rackOpen +

        /* Tableau blanc */
        '<g class="whiteboard">' +
          '<rect x="424" y="114" width="256" height="164" rx="11" fill="#000" opacity=".4" filter="url(#glowSoft)"/>' +
          '<rect x="420" y="108" width="256" height="164" rx="11" fill="#0a1825" stroke="#355a72" stroke-width="3"/>' +
          '<rect x="428" y="116" width="240" height="142" rx="6" fill="url(#boardGrad)"/>' +
          '<g stroke="#2d5568" stroke-opacity=".12" stroke-width="1"><path d="M428 156H668M428 196H668M428 236H668M508 116V258M588 116V258"/></g>' +
          '<text x="444" y="140" class="svg-mono" font-size="10.5" font-weight="700" letter-spacing="2.2" fill="#4b6d7e">MOT DE PASSE</text>' +
          '<text x="444" y="186" class="svg-hand" font-size="38" font-weight="700" fill="#12374b" transform="rotate(-2 540 172)">admin123</text>' +
          '<path d="M444 198c42 6 96-6 172 2" fill="none" stroke="#ef6f5c" stroke-width="3" stroke-linecap="round"/>' +
          '<text x="444" y="224" class="svg-hand" font-size="11.5" fill="#3f6074">Wi-Fi : NovaLogis_Guest</text>' +
          '<text x="444" y="244" class="svg-hand" font-size="11.5" fill="#3f6074">Salle B-02 — ne pas effacer</text>' +
          '<circle cx="438" cy="126" r="3.2" fill="#39e2ff"/><circle cx="658" cy="126" r="3.2" fill="#ffc857"/>' +
          '<rect x="472" y="272" width="116" height="6" rx="3" fill="#284556"/>' +
          '<rect x="486" y="268" width="20" height="5" rx="2" fill="#39e2ff"/><rect x="516" y="268" width="20" height="5" rx="2" fill="#ef6f5c"/><rect x="546" y="268" width="20" height="5" rx="2" fill="#ffc857"/>' +
        '</g>' +

        /* Horloge murale */
        '<g class="wall-clock" aria-hidden="true">' +
          '<circle cx="786" cy="186" r="48" fill="#000" opacity=".38" filter="url(#glowSoft)"/>' +
          '<circle cx="780" cy="178" r="49" fill="#13293b" stroke="#3d647c" stroke-width="4"/>' +
          '<circle cx="780" cy="178" r="39" fill="#e7f0eb"/>' +
          '<g stroke="#2c4e60" stroke-width="2" stroke-linecap="round">' +
            '<path d="M780 144v6M780 206v6M746 178h6M808 178h6M804 154l-4 4M760 198l-4 4M804 202l-4-4M760 158l-4-4"/>' +
          '</g>' +
          '<g class="svg-mono" font-size="8.5" font-weight="700" fill="#33566a" text-anchor="middle"><text x="780" y="159">12</text><text x="798" y="181.5">3</text><text x="780" y="202">6</text><text x="761" y="181.5">9</text></g>' +
          '<line id="clock-hour" x1="780" y1="178" x2="780" y2="156" stroke="#173447" stroke-width="4.6" stroke-linecap="round"/>' +
          '<line id="clock-minute" x1="780" y1="180" x2="780" y2="146" stroke="#173447" stroke-width="3" stroke-linecap="round"/>' +
          '<line class="clock-second" x1="780" y1="188" x2="780" y2="142" stroke="#ef6f5c" stroke-width="1.5" stroke-linecap="round"/>' +
          '<circle cx="780" cy="178" r="4.2" fill="#173447"/><circle cx="780" cy="178" r="1.5" fill="#ef6f5c"/>' +
        '</g>' +

        /* Bureau */
        '<ellipse cx="670" cy="610" rx="226" ry="21" fill="#000" opacity=".5" filter="url(#glowSoft)"/>' +
        '<rect x="500" y="462" width="332" height="130" fill="#030b12" opacity=".72"/>' +
        '<rect x="492" y="462" width="15" height="132" rx="2" fill="#0b1a27" stroke="#28485d"/>' +
        '<rect x="500" y="556" width="274" height="8" rx="2" fill="#0a1724" stroke="#1f3b4e"/>' +
        '<g>' +
          '<rect x="776" y="462" width="76" height="130" rx="3" fill="#0b1a27" stroke="#28485d"/>' +
          '<rect x="783" y="469" width="62" height="34" rx="3" fill="#0f2132" stroke="#2b4c63"/><rect x="802" y="484" width="24" height="3" rx="1.5" fill="#5f8fa9"/>' +
          '<rect x="783" y="510" width="62" height="34" rx="3" fill="#0f2132" stroke="#2b4c63"/><rect x="802" y="525" width="24" height="3" rx="1.5" fill="#5f8fa9"/>' +
          '<rect x="783" y="551" width="62" height="34" rx="3" fill="#0f2132" stroke="#2b4c63"/><rect x="802" y="566" width="24" height="3" rx="1.5" fill="#5f8fa9"/>' +
        '</g>' +
        '<rect x="480" y="454" width="380" height="15" rx="4" fill="#0a1825" stroke="#2a4b61"/>' +
        '<rect x="484" y="436" width="372" height="22" rx="5" fill="url(#deskGrad)" stroke="#42657d"/>' +
        '<path d="M496 442H842" stroke="#a4d4ee" stroke-opacity=".22" stroke-width="1.5" stroke-linecap="round"/>' +

        /* Mug */
        '<g class="mug">' +
          '<path d="M529 424c9 0 9 12 0 12" fill="none" stroke="#c99544" stroke-width="3"/>' +
          '<rect x="508" y="416" width="22" height="23" rx="4" fill="#d9a54b" stroke="#f1c36f" stroke-width="1.2"/>' +
          '<ellipse cx="519" cy="417" rx="11" ry="3.4" fill="#3a2415"/>' +
          '<path class="steam steam--1" d="M514 410c-3-5 3-7 0-12" fill="none" stroke="#bfe9f7" stroke-width="1.6" stroke-linecap="round" opacity=".45"/>' +
          '<path class="steam steam--2" d="M522 409c3-5-3-8 0-13" fill="none" stroke="#bfe9f7" stroke-width="1.6" stroke-linecap="round" opacity=".38"/>' +
        '</g>' +

        /* Écran, session ouverte et post-it */
        '<rect x="594" y="434" width="88" height="9" rx="4.5" fill="#132a3b" stroke="#3e6279"/>' +
        '<rect x="622" y="424" width="26" height="14" fill="#0f2232" stroke="#31546a"/>' +
        '<rect x="550" y="296" width="178" height="136" rx="10" fill="#000" opacity=".35" filter="url(#glowSoft)"/>' +
        '<rect x="546" y="292" width="178" height="134" rx="10" fill="#08141f" stroke="#3a5f77" stroke-width="2"/>' +
        '<rect x="555" y="301" width="160" height="110" rx="2" fill="url(#screenGrad)"/>' +
        '<g clip-path="url(#screenClip)">' +
          '<rect x="555" y="301" width="160" height="110" fill="url(#screenGrad)"/>' +
          '<rect x="562" y="314" width="11" height="11" rx="2" fill="#ffc857" opacity=".85"/><rect x="562" y="331" width="11" height="11" rx="2" fill="#39e2ff" opacity=".65"/><rect x="562" y="348" width="11" height="11" rx="2" fill="#3cf2b0" opacity=".55"/>' +
          '<rect x="582" y="326" width="98" height="56" rx="4" fill="#0c2032" stroke="#2d5a75" opacity=".95"/>' +
          '<circle cx="589" cy="333" r="1.7" fill="#ff6174"/><circle cx="595" cy="333" r="1.7" fill="#ffc857"/><circle cx="601" cy="333" r="1.7" fill="#3cf2b0"/>' +
          '<path d="M590 345h34M590 353h58M590 361h46M590 369h28" stroke="#5a9bb9" stroke-width="2.4" stroke-linecap="round" opacity=".55"/>' +
          '<rect x="650" y="342" width="22" height="30" rx="2" fill="#12324a" stroke="#2f607e"/>' +
          '<rect x="561" y="306" width="86" height="13" rx="4" fill="#ff6174" opacity=".2" stroke="#ff8393" stroke-opacity=".55" stroke-width=".8"/>' +
          '<text x="566" y="315.2" class="svg-mono" font-size="5.7" font-weight="700" letter-spacing=".5" fill="#ffb0ba">SESSION OUVERTE</text>' +
          '<rect x="555" y="398" width="160" height="13" fill="#05121c" opacity=".92"/>' +
          '<rect x="560" y="402" width="6" height="6" rx="1.2" fill="#39e2ff"/><rect x="570" y="403" width="5" height="5" rx="1" fill="#3cf2b0" opacity=".75"/><rect x="579" y="403" width="5" height="5" rx="1" fill="#ffc857" opacity=".7"/>' +
          '<text x="710" y="407.5" text-anchor="end" class="svg-mono" font-size="6.4" fill="#a8cde0">02:17</text>' +
          '<polygon points="604,301 636,301 588,411 555,411 555,382" fill="#fff" opacity=".055"/>' +
        '</g>' +
        '<circle cx="556" cy="419" r="2" fill="#3cf2b0"/>' +
        '<g class="postit" transform="rotate(4 694 314)">' +
          '<rect x="677" y="294" width="38" height="42" rx="2" fill="#000" opacity=".35"/>' +
          '<rect x="675" y="291" width="38" height="42" rx="1.5" fill="#ffe27a" stroke="#f0c954" stroke-width="1"/>' +
          '<path d="M702 333 713 333 713 322Z" fill="#d8b34a"/>' +
          '<rect x="687" y="286" width="15" height="6" rx="1" fill="#c6e6f2" opacity=".75"/>' +
          '<text x="680" y="304" class="svg-mono" font-size="6.8" font-weight="700" letter-spacing=".5" fill="#574416">MDP</text>' +
          '<text x="680" y="316" class="svg-mono" font-size="6.6" font-weight="700" fill="#252a2e">Nova2026</text>' +
          '<path d="M680 323c8 3 16-2 23 1" fill="none" stroke="#d45a4a" stroke-width="1.5" stroke-linecap="round"/>' +
        '</g>' +

        /* Clavier, souris, tour et clé USB */
        '<g class="keyboard">' +
          '<rect x="572" y="444" width="128" height="14" rx="3" fill="#0b1a27" stroke="#355970"/>' +
          '<path d="M578 449h116M578 453.5h116" stroke="#3b6079" stroke-width="2" stroke-linecap="round" stroke-dasharray="4 3" opacity=".85"/>' +
        '</g>' +
        '<ellipse cx="717" cy="451" rx="8.5" ry="5.5" fill="#0c1c2a" stroke="#3b6079"/><path d="M717 447v4" stroke="#5f8fa9" stroke-width="1.2"/>' +
        '<rect x="746" y="348" width="64" height="98" rx="6" fill="#000" opacity=".4" filter="url(#glowSoft)"/>' +
        '<rect x="742" y="344" width="62" height="98" rx="5" fill="url(#towerGrad)" stroke="#3d637b" stroke-width="2"/>' +
        '<path d="M748 350H798" stroke="#39e2ff" stroke-opacity=".45" stroke-width="1.6" stroke-linecap="round"/>' +
        '<circle cx="753" cy="361" r="4.2" fill="#07131e" stroke="#3a6078"/>' +
        '<circle class="rack-led rack-led--green" cx="753" cy="361" r="2" style="animation-delay:-.4s;animation-duration:3s"/>' +
        '<rect x="748" y="388" width="48" height="34" rx="4" fill="#06131f" stroke="#3adfff" stroke-opacity=".45"/>' +
        '<text x="772" y="406" text-anchor="middle" class="svg-mono" font-size="13" font-weight="700" fill="#5eeaff">&gt;_</text>' +
        '<text x="772" y="416" text-anchor="middle" class="svg-mono" font-size="5.4" letter-spacing=".7" fill="#a4d8e8">TERMINAL</text>' +
        '<path d="M750 428h44M750 432h44M750 436h30" stroke="#27465b" stroke-width="1.6" stroke-linecap="round"/>' +
        '<rect x="799" y="362" width="6" height="11" rx="1" fill="#05101a"/>' +
        '<rect x="803" y="365" width="10" height="7" fill="#b7cbd5"/>' +
        '<rect x="812" y="361" width="38" height="17" rx="4" fill="#243b4f" stroke="#7ba5bf" stroke-width="1.2"/>' +
        '<circle cx="814.5" cy="369.5" r="2.6" fill="#ffc857" class="rack-led rack-led--amber" style="animation-delay:-.2s;animation-duration:1.2s"/>' +
        '<rect x="825" y="364" width="10" height="10" rx="1.6" fill="#f4ecd8"/>' +
        '<text x="830" y="371.8" text-anchor="middle" font-size="8" font-weight="700" fill="#243b4f">?</text>' +
        '<circle cx="842" cy="369.5" r="2.8" fill="#0a1520" stroke="#7ba5bf" stroke-width="1"/>' +

        /* Porte blindée */
        '<rect x="902" y="126" width="220" height="480" rx="8" fill="#162c3c" stroke="#365b73" stroke-width="2"/>' +
        '<rect x="910" y="134" width="204" height="464" rx="5" fill="#0b1925" stroke="#2a4a60" stroke-width="1.5"/>' +
        '<rect x="922" y="154" width="178" height="434" rx="4" fill="#02070c"/>' +
        '<rect class="door-light" x="922" y="154" width="178" height="434" rx="4" fill="url(#exitGrad)"/>' +
        '<g class="door-leaf">' +
          '<rect x="925" y="157" width="172" height="428" rx="4" fill="url(#doorGrad)" stroke="#4b728b" stroke-width="2"/>' +
          '<rect x="935" y="167" width="152" height="408" rx="4" fill="none" stroke="#385b73" stroke-width="1.4"/>' +
          '<rect x="935" y="175" width="152" height="20" fill="url(#hazardPattern)" opacity=".78"/>' +
          '<rect x="935" y="547" width="152" height="20" fill="url(#hazardPattern)" opacity=".78"/>' +
          '<circle cx="941" cy="170" r="2.5" fill="#7ba5bf"/><circle cx="1081" cy="170" r="2.5" fill="#7ba5bf"/><circle cx="941" cy="572" r="2.5" fill="#7ba5bf"/><circle cx="1081" cy="572" r="2.5" fill="#7ba5bf"/>' +
          '<rect x="970" y="214" width="82" height="50" rx="6" fill="#06111b" stroke="#4e7791" stroke-width="2.5"/>' +
          '<rect x="975" y="219" width="72" height="40" rx="3" fill="url(#glassGrad)"/>' +
          '<path d="M979 252 996 226M990 255 1008 226M1026 255 1041 231" stroke="#9fe8ff" stroke-opacity=".35" stroke-width="2" stroke-linecap="round"/>' +
          '<path d="M1011 219v40M975 239h72" stroke="#3d6078" stroke-width="3" opacity=".85"/>' +
          '<rect x="955" y="278" width="112" height="22" rx="3" fill="#0a1a27" stroke="#32556c"/>' +
          '<text x="1011" y="292" text-anchor="middle" class="svg-mono" font-size="7.6" font-weight="700" letter-spacing="1.4" fill="#9fc4d8">ACCÈS RESTREINT</text>' +
          '<circle cx="1011" cy="384" r="39" fill="#000" opacity=".35" filter="url(#glowSoft)"/>' +
          '<circle cx="1011" cy="382" r="35" fill="#0b1b29" stroke="#4f7892" stroke-width="3"/>' +
          '<circle cx="1011" cy="382" r="23" fill="#112b3d" stroke="#6da9c7" stroke-width="2"/>' +
          '<path d="M1011 362v40M991 382h40M997 368l28 28M1025 368l-28 28" stroke="#8fb9cf" stroke-width="4.2" stroke-linecap="round"/>' +
          '<circle cx="1011" cy="382" r="9" fill="#b8d8e8" stroke="#e0f5ff" stroke-width="1.5"/>' +
          '<circle cx="1011" cy="381" r="2.6" fill="#173447"/><path d="M1011 383v5" stroke="#173447" stroke-width="2" stroke-linecap="round"/>' +
          '<rect x="939" y="492" width="144" height="36" rx="5" fill="#06131e" stroke="#294b61"/>' +
          '<circle class="door-status-led" cx="952" cy="510" r="3.8" fill="#ff6174"/>' +
          '<text class="door-status-text svg-mono" x="1020" y="513.5" text-anchor="middle" font-size="8.2" font-weight="700" letter-spacing="1.5" fill="#ff8c99">VERROUILLÉ</text>' +
        '</g>' +
        '<rect x="962" y="88" width="100" height="26" rx="6" fill="#071721" stroke="#3cf2b0" stroke-opacity=".55" stroke-width="1.5"/>' +
        '<circle class="rack-led rack-led--green" cx="974" cy="101" r="2.5" style="animation-delay:-.6s;animation-duration:2.8s"/>' +
        '<text x="1016" y="105" text-anchor="middle" class="svg-mono" font-size="11" font-weight="800" letter-spacing="3" fill="#8cf7d3" filter="url(#glowGreen)">SORTIE</text>' +
        '<path d="M1142 402c0 30 30 44 30 74s-22 84-38 116" fill="none" stroke="#1a3b50" stroke-width="4" stroke-linecap="round"/>' +
        '<rect x="1117" y="322" width="50" height="80" rx="7" fill="url(#keypadGrad)" stroke="#476e87" stroke-width="2"/>' +
        '<rect x="1124" y="329" width="36" height="14" rx="3" fill="#06140f" stroke="#2e7d63"/>' +
        '<text class="keypad-text svg-mono" x="1142" y="339.2" text-anchor="middle" font-size="7.4" font-weight="700" letter-spacing="1.4" fill="#64f7bb">· · ·</text>' +
        keypadKeys() +

        '<rect width="1200" height="760" fill="url(#vignette)" pointer-events="none"/>' +
      '</svg>'
    );
  }

  /* ------------------------------------------------------------------ */
  /* Hotspots HTML superposés au SVG                                     */
  /* ------------------------------------------------------------------ */
  function pinPosition(value) {
    return ['top-right', 'top-left', 'bottom-right', 'bottom-left'].indexOf(value) >= 0 ? value : 'top-right';
  }

  function tagPosition(value) {
    return value === 'bottom' ? 'bottom' : 'top';
  }

  function hotspotStyle(box) {
    return 'left:' + box.x + '%;top:' + box.y + '%;width:' + box.w + '%;height:' + box.h + '%';
  }

  function flawHotspot(flaw) {
    return (
      '<button type="button" class="hotspot hotspot--flaw" data-action="flaw" data-id="' + escapeHtml(flaw.id) + '" data-pin="' + pinPosition(flaw.pin) + '" data-tag="' + tagPosition(flaw.tagPosition) + '" style="' + hotspotStyle(flaw.hitbox) + '" aria-label="Inspecter : ' + escapeHtml(flaw.label) + '">' +
        '<span class="hotspot__outline" aria-hidden="true"></span>' +
        '<span class="hotspot__pin" aria-hidden="true">' +
          '<span class="hotspot__pin-icon hotspot__pin-icon--default">' + icon('search') + '</span>' +
          '<span class="hotspot__pin-icon hotspot__pin-icon--done">' + icon('check') + '</span>' +
        '</span>' +
        '<span class="hotspot__tag" aria-hidden="true">' + escapeHtml(flaw.label) + '</span>' +
      '</button>'
    );
  }

  function accessHotspot(access) {
    const pinName = access.kind === 'door' ? 'door' : 'terminal';
    const aria = access.kind === 'door'
      ? 'Examiner la porte blindée et son digicode'
      : 'Ouvrir le terminal du poste pour les énigmes';
    return (
      '<button type="button" class="hotspot hotspot--access hotspot--' + escapeHtml(access.kind) + '" data-action="access" data-id="' + escapeHtml(access.id) + '" data-pin="' + pinPosition(access.pin) + '" data-tag="' + tagPosition(access.tagPosition) + '" style="' + hotspotStyle(access.hitbox) + '" aria-label="' + escapeHtml(aria) + '">' +
        '<span class="hotspot__outline" aria-hidden="true"></span>' +
        '<span class="hotspot__pin" aria-hidden="true"><span class="hotspot__pin-icon hotspot__pin-icon--default">' + icon(pinName) + '</span></span>' +
        '<span class="hotspot__tag" aria-hidden="true"><span>' + escapeHtml(access.label) + '</span><span class="hotspot__tag-count" data-count-for="' + escapeHtml(access.id) + '"></span></span>' +
      '</button>'
    );
  }

  function aliasHotspot(access, alias) {
    return (
      '<button type="button" class="hotspot hotspot--access hotspot--ghost" data-action="access" data-id="' + escapeHtml(access.id) + '" data-pin="top-right" data-tag="top" style="' + hotspotStyle(alias.hitbox) + '" aria-label="' + escapeHtml(alias.label) + '">' +
        '<span class="hotspot__outline" aria-hidden="true"></span>' +
        '<span class="hotspot__tag" aria-hidden="true">' + escapeHtml(alias.label) + '</span>' +
      '</button>'
    );
  }

  function renderOverlay() {
    const flaws = dataRef.flaws.map(flawHotspot).join('');
    const access = dataRef.accessPoints.map(function (point) {
      const aliases = (point.aliases || []).map(function (alias) { return aliasHotspot(point, alias); }).join('');
      return aliases + accessHotspot(point);
    }).join('');
    return flaws + access;
  }

  function renderDock() {
    const flawButtons = dataRef.flaws.map(function (flaw) {
      const iconName = FLAW_ICON_BY_ID[flaw.id] || 'search';
      return (
        '<button type="button" class="dock-btn dock-btn--flaw" data-action="flaw" data-id="' + escapeHtml(flaw.id) + '">' +
          '<span class="dock-btn__icon" aria-hidden="true">' + icon(iconName) + '</span>' +
          '<span class="dock-btn__label">' + escapeHtml(flaw.shortLabel || flaw.label) + '</span>' +
          '<span class="dock-btn__state" data-dock-state="' + escapeHtml(flaw.id) + '" aria-hidden="true"></span>' +
        '</button>'
      );
    }).join('');
    const accessButtons = dataRef.accessPoints.map(function (point) {
      const iconName = point.kind === 'door' ? 'door' : 'terminal';
      return (
        '<button type="button" class="dock-btn dock-btn--access" data-action="access" data-id="' + escapeHtml(point.id) + '">' +
          '<span class="dock-btn__icon" aria-hidden="true">' + icon(iconName) + '</span>' +
          '<span class="dock-btn__label">' + escapeHtml(point.shortLabel || point.label) + '</span>' +
          '<span class="dock-btn__state" data-dock-state="' + escapeHtml(point.id) + '" aria-hidden="true"></span>' +
        '</button>'
      );
    }).join('');
    return (
      '<div class="dock__head"><span>Points d’inspection</span><span>Touche un élément</span></div>' +
      '<div class="dock__grid">' + flawButtons + accessButtons + '</div>'
    );
  }

  function setClock() {
    const now = new Date();
    const minutes = now.getMinutes() + now.getSeconds() / 60;
    const hours = (now.getHours() % 12) + minutes / 60;
    const hourHand = roomEl.querySelector('#clock-hour');
    const minuteHand = roomEl.querySelector('#clock-minute');
    if (hourHand) hourHand.setAttribute('transform', 'rotate(' + (hours * 30).toFixed(2) + ' 780 178)');
    if (minuteHand) minuteHand.setAttribute('transform', 'rotate(' + (minutes * 6).toFixed(2) + ' 780 178)');
  }

  function mount(options) {
    stageEl = options.stage;
    dockEl = options.dock;
    dataRef = options.data;
    handlersRef = options.handlers;

    stageEl.innerHTML =
      '<div class="room" id="room">' +
        buildSvg() +
        '<div class="room__meta room__meta--left" aria-hidden="true"><span class="rec-dot"></span> CAM 01 · SALLE SERVEUR B-02</div>' +
        '<div class="room__meta room__meta--right" aria-hidden="true">NOVA·LOGIS / 02:17</div>' +
        '<div class="room__hotspots">' + renderOverlay() + '</div>' +
        '<div class="room__flash" aria-hidden="true"></div>' +
      '</div>';
    roomEl = stageEl.querySelector('.room');

    if (dockEl) {
      dockEl.innerHTML = renderDock();
    }

    function handleClick(event) {
      const button = event.target.closest('[data-action][data-id]');
      if (!button) return;
      const action = button.getAttribute('data-action');
      const id = button.getAttribute('data-id');
      if (action === 'flaw' && typeof handlersRef.onFlaw === 'function') {
        handlersRef.onFlaw(id);
      } else if (action === 'access' && typeof handlersRef.onAccess === 'function') {
        handlersRef.onAccess(id);
      }
    }

    roomEl.addEventListener('click', handleClick);
    if (dockEl) dockEl.addEventListener('click', handleClick);
    setClock();
  }

  /* Met à jour les pastilles, la porte et les compteurs. */
  function update(progress) {
    if (!roomEl) return;
    const flawsFound = progress.flawsFound || new Set();
    const accessCounts = progress.accessCounts || {};
    const ready = Boolean(progress.ready);

    roomEl.classList.toggle('is-ready', ready);

    dataRef.flaws.forEach(function (flaw) {
      const solved = flawsFound.has(flaw.id);
      roomEl.querySelectorAll('.hotspot--flaw[data-id="' + flaw.id + '"]').forEach(function (hotspot) {
        hotspot.classList.toggle('is-solved', solved);
        hotspot.setAttribute('aria-label', (solved ? 'Revoir la faille : ' : 'Inspecter : ') + flaw.label);
      });
      if (dockEl) {
        const dockButton = dockEl.querySelector('.dock-btn--flaw[data-id="' + flaw.id + '"]');
        const state = dockEl.querySelector('[data-dock-state="' + flaw.id + '"]');
        if (dockButton) dockButton.classList.toggle('is-solved', solved);
        if (state) state.innerHTML = solved ? icon('check') : '';
      }
    });

    dataRef.accessPoints.forEach(function (access) {
      const counts = accessCounts[access.id] || { solved: 0, total: 0 };
      const cleared = counts.total > 0 && counts.solved >= counts.total;
      roomEl.querySelectorAll('.hotspot--access[data-id="' + access.id + '"]').forEach(function (hotspot) {
        hotspot.classList.toggle('is-cleared', cleared);
      });
      const countEl = roomEl.querySelector('[data-count-for="' + access.id + '"]');
      if (countEl) countEl.textContent = counts.solved + '/' + counts.total;
      if (dockEl) {
        const dockButton = dockEl.querySelector('.dock-btn--access[data-id="' + access.id + '"]');
        const state = dockEl.querySelector('[data-dock-state="' + access.id + '"]');
        if (dockButton) dockButton.classList.toggle('is-cleared', cleared);
        if (state) state.textContent = counts.solved + '/' + counts.total;
      }
    });

    const statusText = roomEl.querySelector('.door-status-text');
    const keypadText = roomEl.querySelector('.keypad-text');
    if (statusText) statusText.textContent = ready ? 'ACCÈS AUTORISÉ' : 'VERROUILLÉ';
    if (keypadText) keypadText.textContent = ready ? 'OK' : '· · ·';
  }

  function reset() {
    if (!roomEl) return;
    roomEl.classList.remove('is-opening', 'is-ready');
    const statusText = roomEl.querySelector('.door-status-text');
    const keypadText = roomEl.querySelector('.keypad-text');
    if (statusText) statusText.textContent = 'VERROUILLÉ';
    if (keypadText) keypadText.textContent = '· · ·';
  }

  function openDoor(onOpened) {
    if (!roomEl) {
      if (typeof onOpened === 'function') onOpened();
      return;
    }
    roomEl.classList.add('is-ready', 'is-opening');
    const statusText = roomEl.querySelector('.door-status-text');
    const keypadText = roomEl.querySelector('.keypad-text');
    if (statusText) statusText.textContent = 'OUVERT';
    if (keypadText) keypadText.textContent = 'OK';
    const reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.setTimeout(function () {
      if (typeof onOpened === 'function') onOpened();
    }, reduced ? 180 : 1450);
  }

  PORT22.Room = {
    mount: mount,
    update: update,
    reset: reset,
    openDoor: openDoor
  };
})();
