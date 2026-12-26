# 素材台帳・判断と失敗の記録

基準 main 9d5398f（2026-12-27更新）。公開リポジトリと非公開の復旧用データは分けて管理する。2026-12-26に素材方式をTripo 3D路線からイラスト＋動画方式へ転換したため、Tripo/Hunyuan/Blender関連の記録は履歴として保持する。

| 対象 | 状況・出所 |
|---|---|
| [ネクシア三面図](assets/character/ネクシア.png) | Git blob 1b5d5b903a96ae166fc8139796b6b9012b41e266。1376×768。拡張子は png、内容は JPEG。左から正面・背面・画面左向きの側面。右端に余白、下端にラベルあり。均等三分割を前提にしない。 |
| Hunyuan 候補 | 非公開の復旧セット内 models/hunyuan3d-2mv.glb。10,080,792 bytes。SHA-256 は下記。生成時の原本との一致は未確認。 |
| Tripo 候補 | 9月の取得記録あり。右側面入力版の実体は今回未確認。初回の左入力版と混同しない。 |
| Blender 作業ファイル | nexia_model.blend の実体・最終編集状態は未確認。元のPCやバックアップにある場合はハッシュと保存日時を控え、複製を保全する。 |
| ネクシア走行シート | 16方向×16フレーム。生成9方向（動画由来）＋左右反転7方向。実体は css/player-sprite.css へdata URI埋め込み（暫定）。生成元動画・切り抜き・構築スクリプト（build_video16.py、video16_sources.json、計測GIF）は作業側 nexia-proof/ でリポジトリ未収録。 |
| ネクシア待機シート | 横16方向。css/player-sprite.css へdata URI埋め込み（暫定）。生成元は作業側 nexia-proof/ でリポジトリ未収録。走行とのサイズ・向き整合確認は未実施。 |
| 敵メットール | 盾なし姿、左=通常/右=左右反転の2セルシート（セル466×433）。実体は css/enemy-sprite.css へdata URI埋め込み（暫定）。参照は assets/chips/メットガード1.png。生成元・切り抜きPNGは作業側 enemy-proof/ でリポジトリ未収録。 |
| チップ | [画像制作規約](CHIP_ILLUSTRATION_GUIDELINES.md)と assets/chips/ の実ファイル名を照合。濁点のUnicode表現を含め既存の参照を維持。 |

```text
d7f93d3fa8978c43201640603a4be023ac0edf09c3b8a006e371d6ca1ca3c569
```

## 再発防止

- [9月の制作記録](DEVELOPMENT_STATUS.md)で Hunyuan の PLY 書き出しに失敗し、GLBを取得。採用判断はその後保留。最初の Tripo は側面を left に渡したため比較対象外。現在のスクリプトでは right / REF_RIGHT を使う。二重反転しない。
- [参照画像生成](tools/blender/setup_nexia_references.py)は front, back, right の順。[Tripo入力](tools/tripo/test_nexia_multiview.py)は各方向の名前で照合する。外部API実行は復旧手順に含めない。
- [Tripo取込](tools/blender/import_nexia_tripo_candidate.py)の基準高さは上18、下850。新しい画像の切り出し後の座標と比較する。AI_CANDIDATE と AI_TRIPO_CANDIDATE を別々に保持。

## 復元手順

1. 非公開の作業コピーで実施。既存の作業ファイルがあれば新規セットアップせず複製を開き、リンク切れ、候補、カメラ、UVとテクスチャを確認。
2. 新規復元時だけ、空の作業先で下記を1行ずつ実行。過去の環境記録は Windows 11、Blender 5.2.2 LTS。保存時に自動バックアップが作られない処理があるため、各段階で別途コピーする。

```sh
blender --background --python-exit-code 1 --python tools/blender/setup_nexia_project.py
blender --background --python-exit-code 1 --python tools/blender/setup_nexia_references.py
```

3. assets/character/3d/nexia/ 配下の reference/ の3画像に隣の人物・文字・欠けがないことを確認。照合済みの GLB を同階層の ai/ にコピーし、存在する候補だけ以下の対応で取り込む。生成された .blend は新規再構築版として保存。

| ai/ 内 | リポジトリ直下でのコマンド |
|---|---|
| hunyuan3d-2mv.glb | `blender --background --python-exit-code 1 --python tools/blender/import_nexia_ai_candidate.py` |
| tripo-multiview.glb | `blender --background --python-exit-code 1 --python tools/blender/import_nexia_tripo_candidate.py` |

4. 更新のたびに非公開セットへ .blend、参照画像、関連テクスチャ、比較画像、使用版、SHA-256 を保存。別フォルダで開き直してから台帳を更新する。公開Gitには非公開データやアクセス用URLを含めない。

## スプライト素材の正式化方針（2026-12-27）

- 現在のdata URI埋め込みは、バイナリファイルをpushする経路が使えないための暫定措置。正式化時に走行・待機シートを assets/character/、敵スプライトを assets/ 配下の画像ファイルへ分離し、CSSはファイル参照へ切り替える。分離にはバイナリpush経路の確保が必要（保存済みGitHubログインは拒否されるため、ユーザーの再入力か別経路の確認が前提）。
- data URI差し替え時は接頭辞 `data:image/webp;base64,` の有無と、デコード後の形式・寸法を必ず検証する（2026-12-26に接頭辞欠落で走行中キャラが消える不具合が発生）。
- 生成元（動画・切り抜き・スクリプト）が作業側にしかない間は、再生成・再構築に作業側データが必要。リポジトリへ収録するかは未決定。
- 動画生成上限リセット（2026-12-29 16:59 JST）後に再生成予定: ネクシア南南東+67.5度（正面寄り）、右下+45度（両腕の振り）。再生成時は暫定の方向別サイズ係数（南南東・南南西・真南0.95倍等）を見直す。
