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
  for (let i = WM_ZONES.length - 1; i >= 0; i--) {
    if (Object.keys(ZONES).some(function (key) { return ZONES[key].name === WM_ZONES[i][0]; })) WM_ZONES.splice(i, 1);
  }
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
