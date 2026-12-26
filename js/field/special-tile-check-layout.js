(()=>{
  // 特殊マス見え方確認用の仮配置（2026-12-27 ユーザー指示）。
  // 各特殊マスを2×2ブロックで配置する。正式なステージ配置ではない。
  // プレイヤー初期位置（中央マス row10/col10）と敵出現位置（col13〜14付近）を避け、
  // ブロック左上を row/col とも 3・7・11 に置く。
  // baseTerrain として置くため Wave 切替時の resetTerrain でも維持される。
  const field = window.BattleNetworkField;
  if (!field) return;

  const T = field.TERRAIN;
  const BLOCKS = [
    // [row, col, terrain, options]
    [3, 3, T.POISON],
    [3, 7, T.MAGMA],
    [3, 11, T.HOLE, { holeKind: field.HOLE_KIND.PERMANENT }],
    [7, 3, T.HOLE, { holeKind: field.HOLE_KIND.RESTORABLE }],
    [7, 7, T.ICE],
    [7, 11, T.GRASS],
    [11, 3, T.CRACKED],
    [11, 7, T.WATER],
    [11, 11, T.SAND]
  ];

  for (const [row, col, terrain, options] of BLOCKS) {
    for (let dr = 0; dr < 2; dr++) {
      for (let dc = 0; dc < 2; dc++) {
        field.setBaseTerrain(row + dr, col + dc, terrain, options);
      }
    }
  }

  window.BattleNetworkSpecialTileCheckLayout = Object.freeze({
    blocks: Object.freeze(BLOCKS.map(([row, col, terrain]) => Object.freeze({ row, col, terrain })))
  });
})();
