(()=>{
  const field = window.BattleNetworkField;
  const view = window.BattleNetworkFieldView;
  const scene = document.getElementById('scene');
  const floor = scene?.querySelector('.floor');

  if (!field || !view || !scene || !floor) return;

  const SVG_NS = 'http://www.w3.org/2000/svg';
  const TILE_W = field.TILE_SIZE * view.PROJECTION_X * 2;
  const TILE_H = field.TILE_SIZE * view.PROJECTION_Y * 2;

  // 地形→表示クラス。特殊マスの見た目はここで一元管理する（共通化）。
  // 画像は css/field-grid.css の .terrainTile 系クラスに data URI で埋め込み。
  function terrainClass(tile) {
    switch (tile.currentTerrain) {
      case field.TERRAIN.POISON: return 'terrain-poison';
      case field.TERRAIN.MAGMA: return 'terrain-magma';
      case field.TERRAIN.HOLE:
        return tile.holeKind === field.HOLE_KIND.RESTORABLE
          ? 'terrain-hole-restorable'
          : 'terrain-hole-permanent';
      case field.TERRAIN.CRACKED: return 'terrain-cracked';
      case field.TERRAIN.ICE: return 'terrain-ice';
      case field.TERRAIN.GRASS: return 'terrain-grass';
      case field.TERRAIN.WATER: return 'terrain-water';
      case field.TERRAIN.SAND: return 'terrain-sand';
      default: return null;
    }
  }

  const terrainLayer = document.createElement('div');
  terrainLayer.className = 'terrainTileLayer';
  terrainLayer.setAttribute('aria-hidden', 'true');
  floor.appendChild(terrainLayer);

  // マス単位のDOMは再利用し、通常マスへ戻ったら取り除く。
  const terrainTiles = new Map();

  function renderTerrainTile(tile) {
    if (!tile) return;
    const key = `${tile.row}:${tile.col}`;
    const cls = terrainClass(tile);
    let el = terrainTiles.get(key);
    if (!cls) {
      el?.remove();
      terrainTiles.delete(key);
      return;
    }
    if (!el) {
      el = document.createElement('div');
      el.dataset.terrainTile = key;
      const center = field.tileToWorldCenter(tile.row, tile.col);
      const p = view.project(center.x, center.y);
      el.style.transform = `translate(${p.x - TILE_W / 2}px,${p.y - TILE_H / 2}px)`;
      terrainTiles.set(key, el);
      terrainLayer.appendChild(el);
    }
    el.className = `terrainTile ${cls}`;
    el.style.opacity = '1';
  }

  function renderAllTerrainTiles() {
    field.forEachTile(renderTerrainTile);
  }

  window.addEventListener('battlenetwork:terrainchange', event => {
    const row = Number(event.detail?.row), col = Number(event.detail?.col);
    if (!Number.isFinite(row) || !Number.isFinite(col)) return;
    renderTerrainTile(field.getTile(row, col));
  });

  // 復活直前の点滅（旧 crackout-pattern-test-ui.js から移管）。
  window.addEventListener('battlenetwork:holerestoreblink', event => {
    const row = Number(event.detail?.row), col = Number(event.detail?.col);
    if (!Number.isFinite(row) || !Number.isFinite(col)) return;
    const tile = field.getTile(row, col);
    if (!tile || tile.currentTerrain !== field.TERRAIN.HOLE
      || tile.holeKind !== field.HOLE_KIND.RESTORABLE) return;
    renderTerrainTile(tile);
    const el = terrainTiles.get(`${row}:${col}`);
    if (el) el.style.opacity = event.detail?.visible === true ? '1' : '0';
  });

  function project(worldX, worldY) {
    return view.project(worldX, worldY);
  }

  function createLine(x1, y1, x2, y2, axis, index, edge) {
    const line = document.createElementNS(SVG_NS, 'line');
    line.setAttribute('x1', x1);
    line.setAttribute('y1', y1);
    line.setAttribute('x2', x2);
    line.setAttribute('y2', y2);
    line.setAttribute('class', `fieldGridLine${edge ? ' edge' : ''}`);
    line.dataset.axis = axis;
    line.dataset.index = String(index);
    return line;
  }

  function render() {
    const width = view.SCENE_WIDTH;
    const height = view.SCENE_HEIGHT;
    if (!width || !height) return;

    floor.querySelector('.fieldGridSvg')?.remove();

    const svg = document.createElementNS(SVG_NS, 'svg');
    svg.setAttribute('class', 'fieldGridSvg');
    svg.setAttribute('viewBox', `0 0 ${width} ${height}`);
    svg.setAttribute('preserveAspectRatio', 'none');
    svg.setAttribute('aria-hidden', 'true');

    for (let col = 0; col <= field.GRID_COLS; col++) {
      const x = col * field.TILE_SIZE;
      const start = project(x, 0);
      const end = project(x, field.WORLD_SIZE);
      svg.appendChild(createLine(
        start.x,
        start.y,
        end.x,
        end.y,
        'col',
        col,
        col === 0 || col === field.GRID_COLS
      ));
    }

    for (let row = 0; row <= field.GRID_ROWS; row++) {
      const y = row * field.TILE_SIZE;
      const start = project(0, y);
      const end = project(field.WORLD_SIZE, y);
      svg.appendChild(createLine(
        start.x,
        start.y,
        end.x,
        end.y,
        'row',
        row,
        row === 0 || row === field.GRID_ROWS
      ));
    }

    floor.appendChild(svg);
  }

  window.BattleNetworkFieldRenderer = Object.freeze({ render, renderTerrainTile, renderAllTerrainTiles });
  render();
  renderAllTerrainTiles();
})();
