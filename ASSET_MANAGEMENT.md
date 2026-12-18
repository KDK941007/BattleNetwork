# 素材台帳・判断と失敗の記録

基準 26ab0aa。公開リポジトリと非公開の復旧用データは分けて管理する。

| 対象 | 状況・出所 |
|---|---|
| [ネクシア三面図](assets/character/ネクシア.png) | Git blob 1b5d5b903a96ae166fc8139796b6b9012b41e266。1376×768。拡張子は png、内容は JPEG。左から正面・背面・画面左向きの側面。右端に余白、下端にラベルあり。均等三分割を前提にしない。 |
| Hunyuan 候補 | 非公開の復旧セット内 models/hunyuan3d-2mv.glb。10,080,792 bytes。SHA-256 は下記。生成時の原本との一致は未確認。 |
| Tripo 候補 | 9月の取得記録あり。右側面入力版の実体は今回未確認。初回の左入力版と混同しない。 |
| Blender 作業ファイル | nexia_model.blend の実体・最終編集状態は未確認。元のPCやバックアップにある場合はハッシュと保存日時を控え、複製を保全する。 |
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
