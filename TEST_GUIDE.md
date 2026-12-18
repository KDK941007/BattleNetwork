# 開発環境・引継ぎ試験

## 初回

Git、Python 3、ブラウザを用意。既存の作業場所があれば先に git status を確認し、別ディレクトリで検証する。

```sh
git clone --branch main https://github.com/KDK941007/BattleNetwork.git
cd BattleNetwork
git status --short --branch
git rev-parse HEAD
git log -1 --oneline -- HANDOVER.md
git log -5 --oneline
python -m http.server 8000 --bind 127.0.0.1
```

既存コピーでは git fetch origin の後、git diff --stat HEAD origin/main で差分確認。PowerShell で python が見つからない場合は py -3、Unix 系では python3 も使用可。http://127.0.0.1:8000/ を新しいブラウザプロファイルで開く。停止は Ctrl+C。

## 動作確認

- 開発者ツールで index.html、JS、CSS、画像の読込失敗と例外を確認。旧表示なら [起動HTML](index.html) の参照版と [Service Worker](sw.js) のキャッシュ名、更新後の再読込を確認。
- 移動・旋回・バスター、CUSTOMの開閉と選択、キャノン・ミニボムの予告範囲と命中、被弾、ウェーブ遷移を確認。描画と当たり判定のずれ、移動中の停止を記録。
- 使い捨てプロファイルで設定変更と再読込を試す。所持・進行の IndexedDB、操作設定の localStorage を区別する。実機のデータは削除しない。
- スマホは実機でタッチ、同時操作、画面端、向き切替を確認。PCのループバックURLはスマホからは使えない。PWA確認は利用許可のあるHTTPS環境で行う。
- 記録項目は日時、SHA、端末・OS・ブラウザ、手順、期待値、結果、未確認事項。3D復元は[素材台帳](ASSET_MANAGEMENT.md)に従う。

## 引継ぎの受入条件

1. 新しいコピーで直近の引継ぎ以降に変更があれば確認する。

```sh
git log --oneline "$(git log -1 --format=%H -- HANDOVER.md)..HEAD"
git diff --check
git status --short
```

2. 過去チャットを使わず、現在の工程、保留理由、次の操作、必要なファイル、避ける操作を説明できること。
3. 起動と担当範囲の試験を実施。3Dは実ファイルとハッシュ、リンク解決、三方向表示まで確認できた場合のみ復元済みとする。
4. 作業区切りで HANDOVER.md を更新し、コミット後にリモートの対象ブランチで内容とSHAを照合。中断時は未反映の作業コピーを非公開で保全する。
