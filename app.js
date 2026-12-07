(() => {
  'use strict';

  const SVG_NS = 'http://www.w3.org/2000/svg';
  const TILES = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';
  const PIN = 32; // marker box in px; the disc inside has radius 13 and holds a 16px glyph
  // Phosphor Icons, regular weight (MIT). Credited on credits.html.
  const ICONS = {
    'bank': 'M24,104H48v64H32a8,8,0,0,0,0,16H224a8,8,0,0,0,0-16H208V104h24a8,8,0,0,0,4.19-14.81l-104-64a8,8,0,0,0-8.38,0l-104,64A8,8,0,0,0,24,104Zm40,0H96v64H64Zm80,0v64H112V104Zm48,64H160V104h32ZM128,41.39,203.74,88H52.26ZM248,208a8,8,0,0,1-8,8H16a8,8,0,0,1,0-16H240A8,8,0,0,1,248,208Z',
    'church': 'M228.12,145.14,192,123.47V104a8,8,0,0,0-4-7L136,67.36V48h16a8,8,0,0,0,0-16H136V16a8,8,0,0,0-16,0V32H104a8,8,0,0,0,0,16h16V67.36L68,97.05a8,8,0,0,0-4,7v19.47L27.88,145.14A8,8,0,0,0,24,152v64a8,8,0,0,0,8,8h80a8,8,0,0,0,8-8V168a8,8,0,0,1,16,0v48a8,8,0,0,0,8,8h80a8,8,0,0,0,8-8V152A8,8,0,0,0,228.12,145.14ZM40,156.53l24-14.4V208H40ZM128,144a24,24,0,0,0-24,24v40H80V108.64l48-27.43,48,27.43V208H152V168A24,24,0,0,0,128,144Zm88,64H192V142.13l24,14.4Z',
    'synagogue': 'M208,57.38V32a8,8,0,0,0-16,0V57.38A24,24,0,0,0,176,80v42.21L136,99.36V72a8,8,0,0,0-16,0V99.36L80,122.21V80A24,24,0,0,0,64,57.38V32a8,8,0,0,0-16,0V57.38A24,24,0,0,0,32,80V216a8,8,0,0,0,8,8h72a8,8,0,0,0,8-8V176a8,8,0,0,1,16,0v40a8,8,0,0,0,8,8h72a8,8,0,0,0,8-8V80A24,24,0,0,0,208,57.38ZM200,72a8,8,0,0,1,8,8v24H192V80A8,8,0,0,1,200,72ZM56,72a8,8,0,0,1,8,8v24H48V80A8,8,0,0,1,56,72Zm-8,48H64v88H48Zm80,32a24,24,0,0,0-24,24v32H80V140.64l48-27.43,48,27.43V208H152V176A24,24,0,0,0,128,152Zm64,56V120h16v88Z',
    'cassette-tape': 'M224,48H32A16,16,0,0,0,16,64V192a16,16,0,0,0,16,16H224a16,16,0,0,0,16-16V64A16,16,0,0,0,224,48ZM80,192l12-16h72l12,16Zm144,0H196l-21.6-28.8A8,8,0,0,0,168,160H88a8,8,0,0,0-6.4,3.2L60,192H32V64H224V192ZM176,80H80a32,32,0,0,0,0,64h96a32,32,0,0,0,0-64ZM148.3,96a31.92,31.92,0,0,0,0,32H107.7a31.92,31.92,0,0,0,0-32ZM64,112a16,16,0,1,1,16,16A16,16,0,0,1,64,112Zm112,16a16,16,0,1,1,16-16A16,16,0,0,1,176,128Z',
    'users-four': 'M27.2,126.4a8,8,0,0,0,11.2-1.6,52,52,0,0,1,83.2,0,8,8,0,0,0,11.2,1.59,7.73,7.73,0,0,0,1.59-1.59h0a52,52,0,0,1,83.2,0,8,8,0,0,0,12.8-9.61A67.85,67.85,0,0,0,203,93.51a40,40,0,1,0-53.94,0,67.27,67.27,0,0,0-21,14.31,67.27,67.27,0,0,0-21-14.31,40,40,0,1,0-53.94,0A67.88,67.88,0,0,0,25.6,115.2,8,8,0,0,0,27.2,126.4ZM176,40a24,24,0,1,1-24,24A24,24,0,0,1,176,40ZM80,40A24,24,0,1,1,56,64,24,24,0,0,1,80,40ZM203,197.51a40,40,0,1,0-53.94,0,67.27,67.27,0,0,0-21,14.31,67.27,67.27,0,0,0-21-14.31,40,40,0,1,0-53.94,0A67.88,67.88,0,0,0,25.6,219.2a8,8,0,1,0,12.8,9.6,52,52,0,0,1,83.2,0,8,8,0,0,0,11.2,1.59,7.73,7.73,0,0,0,1.59-1.59h0a52,52,0,0,1,83.2,0,8,8,0,0,0,12.8-9.61A67.85,67.85,0,0,0,203,197.51ZM80,144a24,24,0,1,1-24,24A24,24,0,0,1,80,144Zm96,0a24,24,0,1,1-24,24A24,24,0,0,1,176,144Z',
    'sun': 'M120,40V16a8,8,0,0,1,16,0V40a8,8,0,0,1-16,0Zm72,88a64,64,0,1,1-64-64A64.07,64.07,0,0,1,192,128Zm-16,0a48,48,0,1,0-48,48A48.05,48.05,0,0,0,176,128ZM58.34,69.66A8,8,0,0,0,69.66,58.34l-16-16A8,8,0,0,0,42.34,53.66Zm0,116.68-16,16a8,8,0,0,0,11.32,11.32l16-16a8,8,0,0,0-11.32-11.32ZM192,72a8,8,0,0,0,5.66-2.34l16-16a8,8,0,0,0-11.32-11.32l-16,16A8,8,0,0,0,192,72Zm5.66,114.34a8,8,0,0,0-11.32,11.32l16,16a8,8,0,0,0,11.32-11.32ZM48,128a8,8,0,0,0-8-8H16a8,8,0,0,0,0,16H40A8,8,0,0,0,48,128Zm80,80a8,8,0,0,0-8,8v24a8,8,0,0,0,16,0V216A8,8,0,0,0,128,208Zm112-88H216a8,8,0,0,0,0,16h24a8,8,0,0,0,0-16Z',
    'moon': 'M233.54,142.23a8,8,0,0,0-8-2,88.08,88.08,0,0,1-109.8-109.8,8,8,0,0,0-10-10,104.84,104.84,0,0,0-52.91,37A104,104,0,0,0,136,224a103.09,103.09,0,0,0,62.52-20.88,104.84,104.84,0,0,0,37-52.91A8,8,0,0,0,233.54,142.23ZM188.9,190.34A88,88,0,0,1,65.66,67.11a89,89,0,0,1,31.4-26A106,106,0,0,0,96,56,104.11,104.11,0,0,0,200,160a106,106,0,0,0,14.92-1.06A89,89,0,0,1,188.9,190.34Z',
    'books': 'M231.65,194.55,198.46,36.75a16,16,0,0,0-19-12.39L132.65,34.42a16.08,16.08,0,0,0-12.3,19l33.19,157.8A16,16,0,0,0,169.16,224a16.25,16.25,0,0,0,3.38-.36l46.81-10.06A16.09,16.09,0,0,0,231.65,194.55ZM136,50.15c0-.06,0-.09,0-.09l46.8-10,3.33,15.87L139.33,66Zm6.62,31.47,46.82-10.05,3.34,15.9L146,97.53Zm6.64,31.57,46.82-10.06,13.3,63.24-46.82,10.06ZM216,197.94l-46.8,10-3.33-15.87L212.67,182,216,197.85C216,197.91,216,197.94,216,197.94ZM104,32H56A16,16,0,0,0,40,48V208a16,16,0,0,0,16,16h48a16,16,0,0,0,16-16V48A16,16,0,0,0,104,32ZM56,48h48V64H56Zm0,32h48v96H56Zm48,128H56V192h48v16Z',
  };
  const CATEGORY_ICONS = {
    'public-leadership': ['bank'],
    'faith-leaders': ['church', 'synagogue'],
    'authors-media-and-witnesses': ['books'],
    'musical-and-ceremonial': ['cassette-tape'],
    'groups': ['users-four'],
  };
  const $ = (id) => document.getElementById(id);
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');

  const panel = $('panel');
  const handle = $('panel-handle');
  const search = $('q');
  const catsEl = $('cats');
  const listEl = $('list');
  const about = $('about');

  let map;
  let selected = null;
  const items = new Map(); // entry id -> { entry, marker, offset, li, button, haystack, visible }
  const hubs = []; // one per shared point: { marker, members }
  const catNames = new Map();

  // Third-party text only ever reaches the page through text nodes and vetted attributes.
  const isUrl = (u) => typeof u === 'string' && /^https?:\/\//i.test(u);
  const isColor = (c) => typeof c === 'string' && /^#[0-9a-f]{6}$/i.test(c);

  function el(tag, attrs = {}, ...kids) {
    const node = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, v);
    node.append(...kids.filter(Boolean));
    return node;
  }

  function link(url, text, attrs = {}) {
    if (!isUrl(url)) return el('span', {}, text);
    return el('a', { href: url, target: '_blank', rel: 'noopener noreferrer', ...attrs }, text);
  }

  function phosphor(name) {
    const svg = document.createElementNS(SVG_NS, 'svg');
    svg.setAttribute('viewBox', '0 0 256 256');
    svg.setAttribute('aria-hidden', 'true');
    svg.setAttribute('class', 'ph');
    const path = document.createElementNS(SVG_NS, 'path');
    path.setAttribute('d', ICONS[name]);
    svg.append(path);
    return svg;
  }

  function iconFor(entry) {
    const [first, jewish] = CATEGORY_ICONS[entry.category] || [];
    const faith = entry.fields.find((f) => f.label === 'Faith Tradition')?.value || '';
    return jewish && /juda|jewish/i.test(faith) ? jewish : first;
  }

  // White or navy glyph, whichever stands out more against the marker colour (both clear 3:1 on the five map colours).
  function glyphOn(color) {
    const [r, g, b] = [1, 3, 5].map((i) => {
      const v = parseInt(color.slice(i, i + 2), 16) / 255;
      return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.3 ? '#1b2a41' : '#ffffff';
  }

  function dot(color) {
    const d = el('span', { class: 'dot', 'aria-hidden': 'true' });
    if (isColor(color)) d.style.setProperty('--c', color);
    return d;
  }

  // Turns each "(7:46:12" stamp in a field value into a link to that moment of the livestream.
  function linkTimestamps(text, timestamps) {
    const frag = document.createDocumentFragment();
    const byToken = new Map(timestamps.filter((t) => isUrl(t.url)).map((t) => [`(${t.label}`, t]));
    let rest = text;
    while (rest) {
      let at = -1;
      let token = '';
      for (const key of byToken.keys()) {
        const i = rest.indexOf(key);
        if (i !== -1 && (at === -1 || i < at)) { at = i; token = key; }
      }
      if (at === -1) break;
      const t = byToken.get(token);
      frag.append(rest.slice(0, at), '(', link(t.url, t.label, { 'aria-label': `Watch at ${t.label} on YouTube` }));
      rest = rest.slice(at + token.length);
    }
    frag.append(rest);
    return frag;
  }

  function details(entry, inPopup) {
    const body = el('div', { class: 'entry-body' });
    if (inPopup) {
      // The body scrolls when the quote is long, so it has to be reachable from the keyboard.
      body.tabIndex = 0;
      body.setAttribute('role', 'group');
      body.setAttribute('aria-label', `Details for ${entry.name}`);
      if (entry.precision === 'city') {
        body.append(el('p', { class: 'entry-approx' }, 'Approximate location: this pin marks the city, not a street address.'));
      }
    }

    const dl = el('dl', { class: 'fields' });
    for (const f of entry.fields) {
      const value = linkTimestamps(String(f.value ?? ''), entry.timestamps);
      dl.append(el('div', { class: 'field' },
        el('dt', {}, String(f.label ?? '')),
        el('dd', {}, f.label === 'Quote' ? el('blockquote', {}, value) : value)));
    }
    body.append(dl);

    const watch = entry.timestamps.filter((t) => isUrl(t.url));
    if (watch.length) {
      body.append(el('ul', { class: 'watch' }, ...watch.map((t) =>
        el('li', {}, link(t.url, `Watch at ${t.label} on YouTube`, { class: 'btn btn-primary' })))));
    }

    const sources = entry.sources.filter((s) => isUrl(s.url));
    if (sources.length) {
      body.append(el('p', { class: 'sources' }, 'Sources', ...sources.map((s, i) =>
        link(s.url, String(s.label ?? i + 1), { 'aria-label': `Source ${s.label ?? i + 1}` }))));
    }

    if (isUrl(entry.sheetUrl)) {
      const row = entry.sheetRow == null ? 'this entry' : `row ${entry.sheetRow}`;
      body.append(el('p', {}, link(entry.sheetUrl, `View ${row} in the companion sheet`)));
    }

    return el('article', { class: 'entry' },
      el('header', { class: 'entry-head' },
        el(inPopup ? 'h2' : 'h3', { class: 'entry-name', tabindex: '-1' }, entry.name),
        el('p', { class: 'entry-cat' }, dot(entry.color), catNames.get(entry.category) || '')),
      body);
  }

  /* Selection */

  function setPanel(open) {
    panel.dataset.open = String(open);
    handle.setAttribute('aria-expanded', String(open));
  }

  function clearSelection() {
    if (!selected) return;
    const s = selected;
    selected = null;
    history.replaceState(null, '', location.pathname + location.search);
    s.button.removeAttribute('aria-current');
    if (s.marker) {
      s.marker.getElement()?.classList.remove('is-selected');
      s.marker.setZIndexOffset(0);
    } else {
      s.button.setAttribute('aria-expanded', 'false');
      s.li.querySelector('.entry')?.remove();
    }
  }

  function openPopup(item) {
    const size = map.getSize();
    const width = Math.min(380, size.x - 40);
    const popup = L.popup({
      minWidth: width,
      maxWidth: width,
      maxHeight: Math.max(140, Math.min(480, size.y - 110)),
      offset: [item.offset[0], item.offset[1] - 7],
      autoPanPadding: [12, 12],
    }).setLatLng(item.marker.getLatLng()).setContent(details(item.entry, true));
    popup.item = item;
    map.openPopup(popup);
    popup.getElement()?.querySelector('.entry-name')?.focus({ preventScroll: true });
  }

  function select(id, travel) {
    const item = items.get(id);
    if (!item) return;
    if (!item.visible) resetFilters();
    clearSelection();
    selected = item;
    history.replaceState(null, '', '#' + encodeURIComponent(id));
    item.button.setAttribute('aria-current', 'true');

    if (!item.marker) {
      map.closePopup();
      item.button.setAttribute('aria-expanded', 'true');
      item.li.append(details(item.entry, false));
      setPanel(true);
      item.li.scrollIntoView({ block: 'nearest' });
      return;
    }

    item.marker.getElement()?.classList.add('is-selected');
    item.marker.setZIndexOffset(1000);
    setPanel(false);
    if (!travel) return openPopup(item);

    map.closePopup();
    const zoom = Math.max(map.getZoom(), 12);
    map.once('moveend', () => { if (selected === item) openPopup(item); });
    if (reduceMotion.matches) map.setView(item.marker.getLatLng(), zoom, { animate: false });
    else map.flyTo(item.marker.getLatLng(), zoom);
  }

  function selectFromHash() {
    let id = location.hash.slice(1);
    try { id = decodeURIComponent(id); } catch { /* keep the raw hash */ }
    if (items.has(id) && items.get(id) !== selected) select(id, true);
  }

  /* Filters */

  function applyFilters() {
    const terms = search.value.toLowerCase().split(/\s+/).filter(Boolean);
    const on = new Set([...catsEl.querySelectorAll('input:checked')].map((i) => i.value));
    let shown = 0;

    for (const item of items.values()) {
      item.visible = on.has(item.entry.category) && terms.every((t) => item.haystack.includes(t));
      item.li.hidden = !item.visible;
      if (item.visible) shown += 1;
      if (item.marker) {
        if (item.visible) item.marker.addTo(map);
        else item.marker.remove();
      }
    }
    for (const hub of hubs) {
      if (hub.members.some((m) => m.visible)) hub.marker.addTo(map);
      else hub.marker.remove();
    }
    for (const group of listEl.children) {
      const n = group.querySelectorAll('li:not([hidden])').length;
      group.hidden = n === 0;
      group.querySelector('.count').textContent = String(n);
    }

    $('status').textContent = shown === items.size ? `${shown} entries` : `${shown} of ${items.size} entries`;
    $('empty').hidden = shown > 0;
    if (selected && !selected.visible) {
      map.closePopup();
      clearSelection();
    }
  }

  function resetFilters() {
    search.value = '';
    for (const input of catsEl.querySelectorAll('input')) input.checked = true;
    applyFilters();
  }

  /* Build */

  // Entries that share a point are fanned into a ring by a fixed number of screen pixels,
  // so each one stays clickable at every zoom level. The hub marks the real point.
  function fanOut(mapped) {
    const groups = new Map();
    for (const item of mapped) {
      const key = `${item.entry.lat},${item.entry.lng}`;
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(item);
    }
    for (const members of groups.values()) {
      const n = members.length;
      if (n === 1) continue;
      const radius = Math.max(20, (n * 34) / (2 * Math.PI));
      members.forEach((item, i) => {
        const angle = (2 * Math.PI * i) / n - Math.PI / 2;
        item.offset = [Math.round(radius * Math.cos(angle)), Math.round(radius * Math.sin(angle))];
      });
      const { lat, lng } = members[0].entry;
      hubs.push({
        members,
        marker: L.marker([lat, lng], {
          icon: L.divIcon({ className: 'hub', iconSize: [8, 8] }),
          interactive: false,
          keyboard: false,
          zIndexOffset: -1000,
        }),
      });
    }
  }

  function makeMarker(item) {
    const { entry, offset } = item;
    const svg = document.createElementNS(SVG_NS, 'svg');
    svg.setAttribute('viewBox', `0 0 ${PIN} ${PIN}`);
    svg.setAttribute('aria-hidden', 'true');
    for (const cls of ['halo', 'disc']) {
      const circle = document.createElementNS(SVG_NS, 'circle');
      circle.setAttribute('class', cls);
      circle.setAttribute('cx', PIN / 2);
      circle.setAttribute('cy', PIN / 2);
      circle.setAttribute('r', 13);
      svg.append(circle);
    }
    const color = isColor(entry.color) ? entry.color : '#5b6470';
    svg.style.setProperty('--c', color);
    const name = iconFor(entry);
    if (name) {
      const glyph = phosphor(name);
      for (const [k, v] of [['x', 8], ['y', 8], ['width', 16], ['height', 16]]) glyph.setAttribute(k, v);
      glyph.style.fill = glyphOn(color);
      svg.append(glyph);
    }

    const marker = L.marker([entry.lat, entry.lng], {
      icon: L.divIcon({
        className: 'pin',
        html: svg,
        iconSize: [PIN, PIN],
        iconAnchor: [PIN / 2 - offset[0], PIN / 2 - offset[1]],
      }),
      title: entry.name,
      alt: entry.name,
    });
    marker.on('click', () => select(entry.id, false));
    marker.on('keypress', (e) => {
      const key = e.originalEvent.key;
      if (key === 'Enter' || key === ' ') {
        e.originalEvent.preventDefault();
        select(entry.id, false);
      }
    });
    return marker;
  }

  function buildMap(mapped) {
    const still = reduceMotion.matches;
    map = L.map('map', { zoomAnimation: !still, fadeAnimation: !still, markerZoomAnimation: !still });
    if (still) {
      // Leaflet animates popup auto-pan and arrow-key panning through panBy with no option to turn it off.
      const panBy = map.panBy;
      map.panBy = (offset, options) => panBy.call(map, offset, { ...options, animate: false });
    }
    // Popups open upward and are panned to the top edge, so the zoom buttons sit in a bottom corner.
    map.zoomControl.setPosition('bottomright');
    L.tileLayer(TILES, {
      maxZoom: 19,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a> contributors',
    }).addTo(map);

    map.on('popupclose', (e) => {
      const item = e.popup.item;
      if (!item) return;
      if (e.popup.getElement()?.contains(document.activeElement)) item.marker.getElement()?.focus();
      if (item === selected) clearSelection();
    });

    if (mapped.length) {
      map.fitBounds(L.latLngBounds(mapped.map((i) => [i.entry.lat, i.entry.lng])), { padding: [48, 48], maxZoom: 12 });
    } else {
      map.setView([38.8895, -77.0353], 11);
    }
  }

  function buildLegend(cats, entries) {
    for (const cat of cats) {
      const members = entries.filter((e) => e.category === cat.id);
      // The swatch takes the colour most of the category's markers use.
      const tally = new Map();
      for (const e of members) tally.set(e.color, (tally.get(e.color) || 0) + 1);
      const color = [...tally].sort((a, b) => b[1] - a[1])[0]?.[0];

      const input = el('input', { type: 'checkbox', value: cat.id });
      input.checked = true;
      if (isColor(color)) input.style.setProperty('--c', color);
      catsEl.append(el('label', { class: 'cat' },
        input,
        el('span', { class: 'cat-icons' }, ...(CATEGORY_ICONS[cat.id] || []).map(phosphor)),
        el('span', { class: 'cat-name' }, cat.name),
        el('span', { class: 'count' }, String(cat.count ?? members.length))));
    }
  }

  function buildList(cats) {
    for (const cat of cats) {
      const members = [...items.values()].filter((i) => i.entry.category === cat.id);
      if (!members.length) continue;
      const ul = el('ul');
      for (const item of members) {
        const { entry } = item;
        const summary = entry.fields.find((f) => f.label === 'Description' || f.label === 'Title');
        item.button = el('button', { type: 'button', class: 'entry-btn' },
          dot(entry.color),
          el('span', { class: 'entry-btn-name' }, entry.name),
          summary && el('span', { class: 'entry-btn-desc' }, String(summary.value)),
          !item.marker && el('span', { class: 'entry-btn-desc' }, 'Not on the map; details open here'));
        if (!item.marker) item.button.setAttribute('aria-expanded', 'false');
        item.button.addEventListener('click', () => {
          if (item === selected && !item.marker) clearSelection();
          else select(entry.id, true);
        });
        item.li = el('li', {}, item.button);
        ul.append(item.li);
      }
      listEl.append(el('section', { class: 'group' },
        el('h2', { class: 'group-head' }, cat.name, el('span', { class: 'count' })),
        ul));
    }
  }

  function buildAbout(data) {
    $('about-intro').append(...(data.intro || []).map((p) => el('p', {}, String(p))));
    const record = $('about-record');
    if (isUrl(data.video?.url)) record.append(el('li', {}, link(data.video.url, 'Full livestream on YouTube')));
    if (isUrl(data.sheet?.url)) record.append(el('li', {}, link(data.sheet.url, 'Companion sheet on Google Sheets')));
    const links = (data.links || []).filter((l) => isUrl(l.url));
    $('about-links').append(...links.map((l) => el('li', {}, link(l.url, String(l.label || l.url)))));
    $('about-links-head').hidden = !links.length;
    $('about-open').hidden = false;
  }

  function render(data) {
    if (!Array.isArray(data?.entries)) throw new Error('directory.json has no entries');
    if (data.title) {
      document.title = data.title;
      $('site-title').textContent = data.title;
    }

    const entries = data.entries.map((e) => ({
      ...e,
      id: String(e.id),
      name: String(e.name ?? ''),
      fields: Array.isArray(e.fields) ? e.fields : [],
      timestamps: Array.isArray(e.timestamps) ? e.timestamps : [],
      sources: Array.isArray(e.sources) ? e.sources : [],
    }));
    const cats = (data.categories || []).map((c) => ({ ...c, name: String(c.name ?? c.id) }));
    for (const e of entries) {
      if (!cats.some((c) => c.id === e.category)) cats.push({ id: e.category, name: String(e.category ?? 'Other') });
    }
    for (const c of cats) catNames.set(c.id, c.name);

    for (const entry of entries) {
      items.set(entry.id, {
        entry,
        offset: [0, 0],
        visible: true,
        haystack: [entry.name, entry.address, ...entry.fields.map((f) => f.value)].join(' ').toLowerCase(),
      });
    }
    const mapped = [...items.values()].filter((i) => Number.isFinite(i.entry.lat) && Number.isFinite(i.entry.lng));

    buildMap(mapped);
    fanOut(mapped);
    for (const item of mapped) item.marker = makeMarker(item);
    buildLegend(cats, entries);
    buildList(cats);
    buildAbout(data);
    applyFilters();
    selectFromHash();
  }

  function notice(text, failed = false) {
    $('notice').hidden = !text;
    $('notice-text').textContent = text || '';
    $('notice').setAttribute('role', failed ? 'alert' : 'status');
    $('reload').hidden = !failed;
  }

  async function load() {
    notice('Loading the directory.');
    try {
      if (!window.L) throw new Error('The map library did not load');
      const res = await fetch('data/directory.json');
      if (!res.ok) throw new Error(`directory.json returned ${res.status}`);
      render(await res.json());
      notice('');
    } catch (err) {
      console.error(err);
      notice('The directory could not be loaded. If you are offline and have not opened this page before, connect and reload.', true);
    }
  }

  /* Wiring */

  search.addEventListener('input', applyFilters);
  catsEl.addEventListener('change', applyFilters);
  $('reset').addEventListener('click', resetFilters);
  $('reload').addEventListener('click', () => location.reload());
  handle.addEventListener('click', () => setPanel(panel.dataset.open !== 'true'));
  $('about-open').addEventListener('click', () => about.showModal());
  about.addEventListener('click', (e) => { if (e.target === about) about.close(); });
  window.addEventListener('hashchange', selectFromHash);

  const themeToggle = $('theme-toggle');
  const systemDark = matchMedia('(prefers-color-scheme: dark)');
  const isDark = () => (document.documentElement.dataset.theme || (systemDark.matches ? 'dark' : 'light')) === 'dark';
  const showTheme = () => {
    themeToggle.replaceChildren(phosphor(isDark() ? 'sun' : 'moon'));
    themeToggle.setAttribute('aria-label', isDark() ? 'Switch to light mode' : 'Switch to dark mode');
    themeToggle.title = themeToggle.getAttribute('aria-label');
  };
  themeToggle.addEventListener('click', () => {
    const theme = isDark() ? 'light' : 'dark';
    document.documentElement.dataset.theme = theme;
    try { localStorage.setItem('theme', theme); } catch (e) { /* private mode: the choice lasts for this visit */ }
    showTheme();
  });
  systemDark.addEventListener('change', showTheme);
  showTheme();

  // Esc closes the innermost open thing: the dialog (natively), then the drawer, then the selection.
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape' || about.open || e.target === search) return;
    if (panel.dataset.open === 'true' && handle.offsetParent) {
      setPanel(false);
      handle.focus();
    } else if (selected?.marker) {
      map.closePopup();
    } else if (selected) {
      const { button } = selected;
      clearSelection();
      button.focus();
    }
  });

  load();
})();
