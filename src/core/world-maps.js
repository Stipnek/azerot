  /* Uploaded artwork is presentation data, not original Blizzard cartography.
     Existing zone/place/save identifiers and all quest records are preserved. */
  const WORLD_MAP_ART = {
    elwynn: { file: 'elwynn.png', uri: '__AZEROT_WORLD_MAP_ELWYNN__', ratio: '__AZEROT_WORLD_RATIO_ELWYNN__' },
    redridge: { file: 'redridge.png', uri: '__AZEROT_WORLD_MAP_REDRIDGE__', ratio: '__AZEROT_WORLD_RATIO_REDRIDGE__' },
    westfall: { file: 'westfall.png', uri: '__AZEROT_WORLD_MAP_WESTFALL__', ratio: '__AZEROT_WORLD_RATIO_WESTFALL__' },
    lochmodan: { file: 'loch-modan.png', uri: '__AZEROT_WORLD_MAP_LOCHMODAN__', ratio: '__AZEROT_WORLD_RATIO_LOCHMODAN__' },
    wetlands_route: { file: 'wetlands.png', uri: '__AZEROT_WORLD_MAP_WETLANDS__', ratio: '__AZEROT_WORLD_RATIO_WETLANDS__' },
    duskwood: { file: 'duskwood.png', uri: '__AZEROT_WORLD_MAP_DUSKWOOD__', ratio: '__AZEROT_WORLD_RATIO_DUSKWOOD__' },
    tirisfal: { file: 'tirisfal-glades.png', uri: '__AZEROT_WORLD_MAP_TIRISFAL__', ratio: '__AZEROT_WORLD_RATIO_TIRISFAL__' },
    hillsbrad: { file: 'hillsbrad.png', uri: '__AZEROT_WORLD_MAP_HILLSBRAD__', ratio: '__AZEROT_WORLD_RATIO_HILLSBRAD__' },
    alterac: { file: 'alterac.png', uri: '__AZEROT_WORLD_MAP_ALTERAC__', ratio: '__AZEROT_WORLD_RATIO_ALTERAC__' },
    arathi: { file: 'arathi.png', uri: '__AZEROT_WORLD_MAP_ARATHI__', ratio: '__AZEROT_WORLD_RATIO_ARATHI__' },
    stranglethorn: { file: 'stranglethorn.png', uri: '__AZEROT_WORLD_MAP_STRANGLETHORN__', ratio: '__AZEROT_WORLD_RATIO_STRANGLETHORN__' },
    dunmorogh: { file: 'dun-morogh.png', uri: '__AZEROT_WORLD_MAP_DUNMOROGH__', ratio: '__AZEROT_WORLD_RATIO_DUNMOROGH__' },
    badlands: { file: 'badlands.png', uri: '__AZEROT_WORLD_MAP_BADLANDS__', ratio: '__AZEROT_WORLD_RATIO_BADLANDS__' },
    teldrassil: { file: 'teldrassil.png', uri: '__AZEROT_WORLD_MAP_TELDRASSIL__', ratio: '__AZEROT_WORLD_RATIO_TELDRASSIL__' },
    darkshore: { file: 'darkshore.png', uri: '__AZEROT_WORLD_MAP_DARKSHORE__', ratio: '__AZEROT_WORLD_RATIO_DARKSHORE__' },
    moonglade: { file: 'moonglade.png', uri: '__AZEROT_WORLD_MAP_MOONGLADE__', ratio: '__AZEROT_WORLD_RATIO_MOONGLADE__' },
    deadwind: { file: 'deadwind-pass.png', uri: '__AZEROT_WORLD_MAP_DEADWIND__', ratio: '__AZEROT_WORLD_RATIO_DEADWIND__' },
    swampofsorrows: { file: 'swamp-of-sorrows.png', uri: '__AZEROT_WORLD_MAP_SWAMP_OF_SORROWS__', ratio: '__AZEROT_WORLD_RATIO_SWAMP_OF_SORROWS__' }
  };
  /* A land of the game has a crest of its own: it leaves the list of the lands still to come. */
  Object.keys(WM_ZONES).forEach(function (land) {
    WM_ZONES[land] = WM_ZONES[land].filter(function (w) { return !Object.keys(ZONES).some(function (key) { return ZONES[key].name === w[0]; }); });
  });
  const worldMapArtStyle = document.createElement('style');
  worldMapArtStyle.id = 'az-world-map-art';
  worldMapArtStyle.textContent = Object.keys(WORLD_MAP_ART).map(function (zone) {
    const art = WORLD_MAP_ART[zone];
    /* Only the zone's data: art and its ratio. How the map is laid out lives in src/styles.css (.map, .map-ly). */
    return '#mapv[data-zone="' + zone + '"]{--map-ratio:' + art.ratio + '}#map[data-zone="' + zone + '"]{background-image:url("' + art.uri + '")}';
  }).join('');
  /* The world map: the Classic pictures of the two continents, cut to the land (scripts/build_classic_maps.py Azeroth Kalimdor). */
  const CONTINENT_ART = {
    'eastern-kingdoms': { file: 'eastern-kingdoms.png', uri: '__AZEROT_WORLD_MAP_CONTINENT__', ratio: '__AZEROT_WORLD_RATIO_CONTINENT__' },
    kalimdor: { file: 'kalimdor.png', uri: '__AZEROT_WORLD_MAP_KALIMDOR__', ratio: '__AZEROT_WORLD_RATIO_KALIMDOR__' }
  };
  worldMapArtStyle.textContent += Object.keys(CONTINENT_ART).map(function (land) {
    const art = CONTINENT_ART[land];
    return '.wm-cv[data-land="' + land + '"] .wm-land{aspect-ratio:' + art.ratio + ';background-image:url("' + art.uri + '")}';
  }).join('');
  document.head.appendChild(worldMapArtStyle);
  /* Names of the lands on the world map: every name takes the side of its crest where it covers least. Pixels.
     items: {x, y, r — the crest, badge — how far the quest count sticks out to the right, w, h — the name}; fixed: [x0, y0, x1, y1] of other marks;
     size: [w, h] of the picture; before: the sides of the last call, kept when nothing better is found. */
  function placeNames(items, fixed, size, before) {
    const SIDES = ['down', 'up', 'right', 'left'], GAP = 2;
    const over = function (a, b) { return Math.max(0, Math.min(a[2], b[2]) - Math.max(a[0], b[0])) * Math.max(0, Math.min(a[3], b[3]) - Math.max(a[1], b[1])); };
    const box = function (n, side) {
      const y = side === 'down' ? n.y + n.r + GAP : side === 'up' ? n.y - n.r - GAP - n.h : n.y - n.h / 2;
      const x = side === 'right' ? n.x + n.r + n.badge + GAP : side === 'left' ? n.x - n.r - GAP - n.w : n.x - n.w / 2;
      return [x, y, x + n.w, y + n.h];
    };
    const crests = items.map(function (n) { return [n.x - n.r, n.y - n.r - (n.badge ? 4 : 0), n.x + n.r + n.badge, n.y + n.r]; });
    const sides = items.map(function (n, i) { return before && before[i] || 'down'; }), boxes = items.map(function (n, i) { return box(n, sides[i]); });
    const cost = function (i, side) {
      const b = box(items[i], side), area = (b[2] - b[0]) * (b[3] - b[1]);
      let c = SIDES.indexOf(side) * .5 + (side === sides[i] ? 0 : .25) + 4 * (area - over(b, [0, 0, size[0], size[1]]));
      crests.forEach(function (r, j) { if (j !== i || side === 'up') c += over(b, r) * 2; });
      fixed.forEach(function (r) { c += over(b, r) * 2; });
      boxes.forEach(function (r, j) { if (j !== i) c += over(b, r); });
      return c;
    };
    for (let pass = 0, moved = true; moved && pass < 8; pass++) {
      moved = false;
      items.forEach(function (n, i) {
        const best = SIDES.map(function (s) { return [cost(i, s), s]; }).sort(function (a, b) { return a[0] - b[0]; })[0];
        if (best[1] !== sides[i]) { sides[i] = best[1]; boxes[i] = box(n, sides[i]); moved = true; }
      });
    }
    return sides;
  }
