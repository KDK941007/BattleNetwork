(() => {
  // バトル画面と通常フィールドで共有する表示仕様。
  // 数値はバトル側の現行仕様を正とし、通常フィールド側はここを参照する。
  // 投影・倍率・タイル寸法・ネクシア表示サイズを変更する場合はこのファイルを変更する。
  const field = window.BattleNetworkField;
  if (!field) throw new Error('BattleNetworkFieldView: logical field grid is not loaded.');

  const WORLD_SIZE = field.WORLD_SIZE;
  const TILE_SIZE = field.TILE_SIZE;
  const GRID_COLS = field.GRID_COLS;
  const GRID_ROWS = field.GRID_ROWS;

  // バトル側の等角投影（game.js / camera-zoom-settings.js の現行値）。
  const PROJECTION_X = .72;
  const PROJECTION_Y = .36;
  const SCENE_WIDTH = WORLD_SIZE * PROJECTION_X * 2;
  const SCENE_HEIGHT = WORLD_SIZE * PROJECTION_Y * 2;

  // バトル側カメラ倍率の現行仕様。
  // camera-zoom-settings.js が保存値を読み、#scene へ scale(zoom) を適用する。
  // 同モジュールが無い場合だけ game.js の固定倍率で描かれる。
  const CAMERA_STORAGE_KEY = 'battleNetworkCameraZoomV2';
  const CAMERA_MIN_ZOOM = .20;
  const CAMERA_MAX_ZOOM = .62;
  const CAMERA_DEFAULT_ZOOM = .58;
  const CAMERA_FALLBACK_ZOOM = .62;
  const CAMERA_FOLLOW = .14;
  const CAMERA_ANCHOR_Y = .58;

  // ネクシアのセル寸法と表示倍率（game.js / player-sprite.js の現行値）。
  const PLAYER_CELL_WIDTH = 108;
  const PLAYER_CELL_HEIGHT = 136;
  const PLAYER_DISPLAY_SCALE = 1.6;
  const PLAYER_VISUAL = Object.freeze({ width: PLAYER_CELL_WIDTH, height: PLAYER_CELL_HEIGHT });

  const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

  function project(x, y) {
    return {
      x: (x - y) * PROJECTION_X + SCENE_WIDTH / 2,
      y: (x + y) * PROJECTION_Y
    };
  }

  function projectDelta(dx, dy) {
    return {
      x: (dx - dy) * PROJECTION_X,
      y: (dx + dy) * PROJECTION_Y
    };
  }

  function directionAngleDegrees(dx, dy) {
    const p = projectDelta(dx, dy);
    return Math.atan2(p.y, p.x) * 180 / Math.PI;
  }

  function screenDirectionToWorld(x, y) {
    const wx = (x / PROJECTION_X + y / PROJECTION_Y) / 2;
    const wy = (y / PROJECTION_Y - x / PROJECTION_X) / 2;
    const length = Math.hypot(wx, wy) || 1;
    return { x: wx / length, y: wy / length };
  }

  function clampZoom(value) {
    return clamp(Number(value), CAMERA_MIN_ZOOM, CAMERA_MAX_ZOOM);
  }

  function loadZoom() {
    const raw = localStorage.getItem(CAMERA_STORAGE_KEY);
    const value = raw === null ? NaN : Number(raw);
    return Number.isFinite(value) && value > 0 ? clampZoom(value) : CAMERA_DEFAULT_ZOOM;
  }

  function getEffectiveZoom() {
    const zoom = window.BattleNetworkCameraZoomSettings?.get?.();
    return Number.isFinite(zoom) && zoom > 0 ? clampZoom(zoom) : CAMERA_FALLBACK_ZOOM;
  }

  function cameraTarget(position, viewportWidth, viewportHeight, zoom) {
    const p = project(position.x, position.y);
    const viewWidth = viewportWidth / zoom;
    const viewHeight = viewportHeight / zoom;
    return {
      x: clamp(p.x - viewWidth / 2, 0, Math.max(0, SCENE_WIDTH - viewWidth)),
      y: clamp(p.y - viewHeight * CAMERA_ANCHOR_Y, 0, Math.max(0, SCENE_HEIGHT - viewHeight))
    };
  }

  function tileDisplaySize(zoom = getEffectiveZoom()) {
    return Object.freeze({
      width: TILE_SIZE * PROJECTION_X * 2 * zoom,
      height: TILE_SIZE * PROJECTION_Y * 2 * zoom
    });
  }

  function playerDisplaySize(zoom = getEffectiveZoom()) {
    return Object.freeze({
      width: PLAYER_CELL_WIDTH * PLAYER_DISPLAY_SCALE * zoom,
      height: PLAYER_CELL_HEIGHT * PLAYER_DISPLAY_SCALE * zoom
    });
  }

  // バトル側 #scene の寸法も共通値から決める（CSS側は同値のフォールバックを持つ）。
  document.documentElement.style.setProperty('--bn-scene-width', `${SCENE_WIDTH}px`);
  document.documentElement.style.setProperty('--bn-scene-height', `${SCENE_HEIGHT}px`);
  document.documentElement.style.setProperty('--bn-player-cell-width', `${PLAYER_CELL_WIDTH}px`);
  document.documentElement.style.setProperty('--bn-player-cell-height', `${PLAYER_CELL_HEIGHT}px`);

  window.BattleNetworkFieldView = Object.freeze({
    WORLD_SIZE,
    TILE_SIZE,
    GRID_COLS,
    GRID_ROWS,
    PROJECTION_X,
    PROJECTION_Y,
    SCENE_WIDTH,
    SCENE_HEIGHT,
    CAMERA_STORAGE_KEY,
    CAMERA_MIN_ZOOM,
    CAMERA_MAX_ZOOM,
    CAMERA_DEFAULT_ZOOM,
    CAMERA_FALLBACK_ZOOM,
    CAMERA_FOLLOW,
    CAMERA_ANCHOR_Y,
    PLAYER_CELL_WIDTH,
    PLAYER_CELL_HEIGHT,
    PLAYER_DISPLAY_SCALE,
    PLAYER_VISUAL,
    project,
    projectDelta,
    directionAngleDegrees,
    screenDirectionToWorld,
    clampZoom,
    loadZoom,
    getEffectiveZoom,
    cameraTarget,
    tileDisplaySize,
    playerDisplaySize
  });
})();
