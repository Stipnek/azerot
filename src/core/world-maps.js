  /* Uploaded artwork is presentation data, not original Blizzard cartography.
     Existing zone/place/save identifiers and all quest records are preserved. */
  const WORLD_MAP_ART = {
    elwynn: { file: 'elwynn.png', uri: '__AZEROT_WORLD_MAP_ELWYNN__', ratio: '__AZEROT_WORLD_RATIO_ELWYNN__' },
    redridge: { file: 'redridge.png', uri: '__AZEROT_WORLD_MAP_REDRIDGE__', ratio: '__AZEROT_WORLD_RATIO_REDRIDGE__' },
    westfall: { file: 'westfall.png', uri: '__AZEROT_WORLD_MAP_WESTFALL__', ratio: '__AZEROT_WORLD_RATIO_WESTFALL__' },
    wetlands_route: { file: 'wetlands.png', uri: '__AZEROT_WORLD_MAP_WETLANDS__', ratio: '__AZEROT_WORLD_RATIO_WETLANDS__' },
    duskwood: { file: 'duskwood.png', uri: '__AZEROT_WORLD_MAP_DUSKWOOD__', ratio: '__AZEROT_WORLD_RATIO_DUSKWOOD__' },
    tirisfal: { file: 'tirisfal-glades.png', uri: '__AZEROT_WORLD_MAP_TIRISFAL__', ratio: '__AZEROT_WORLD_RATIO_TIRISFAL__' },
    hillsbrad: { file: 'hillsbrad.png', uri: '__AZEROT_WORLD_MAP_HILLSBRAD__', ratio: '__AZEROT_WORLD_RATIO_HILLSBRAD__' },
    alterac: { file: 'alterac.png', uri: '__AZEROT_WORLD_MAP_ALTERAC__', ratio: '__AZEROT_WORLD_RATIO_ALTERAC__' }
  };
  for (let i = WM_ZONES.length - 1; i >= 0; i--) {
    if (Object.keys(ZONES).some(function (key) { return ZONES[key].name === WM_ZONES[i][0]; })) WM_ZONES.splice(i, 1);
  }
  const worldMapArtStyle = document.createElement('style');
  worldMapArtStyle.id = 'az-world-map-art';
  worldMapArtStyle.textContent = Object.keys(WORLD_MAP_ART).map(function (zone) {
    const art = WORLD_MAP_ART[zone];
    return '#mapv[data-zone="' + zone + '"]{aspect-ratio:' + art.ratio + '!important;height:auto!important;min-height:0!important;}#map[data-zone="' + zone + '"]{background-image:url("' + art.uri + '")!important;background-size:100% 100%!important;background-position:center!important;background-repeat:no-repeat!important;aspect-ratio:' + art.ratio + '!important;height:auto!important;min-height:0!important;}';
  }).join('');
  document.head.appendChild(worldMapArtStyle);
