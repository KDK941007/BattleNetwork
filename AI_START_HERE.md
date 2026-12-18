# BattleNetwork を再開する

独自キャラクターによる自由移動・バスター・チップ・ウェーブ制のリアルタイムアクション。過去チャットは不要。

1. [共通規約](AGENTS.md) → [現在地](HANDOVER.md) → [開発詳細](DEVELOPMENT_STATUS.md) の対象工程を読む。
2. [環境と試験](TEST_GUIDE.md)に沿って差分を確認。記録より後の変更があれば先に照合する。Git が使えなければ GitHub の main のコミット履歴・ファイル一覧を確認する。
3. 下表から担当箇所を読む。現在の挙動は index.html から読み込まれる実装で確認する。設計と実装が違えば差異を記録し、未決事項は推測で確定しない。

| 作業 | 参照先 |
|---|---|
| 企画・全体像 | [ゲーム方針](GAME_DESIGN.md)・[設計メモ](DESIGN_NOTES.md) |
| ネクシア・復元・過去の失敗 | [素材台帳](ASSET_MANAGEMENT.md)・[制作工程](DEVELOPMENT_STATUS.md) |
| チップ・保存 | [マスタ](MASTER_DATA_DESIGN.md)・[イラスト](CHIP_ILLUSTRATION_GUIDELINES.md) |
| 移動・攻撃・地形 | [フィールド](FIELD_COMBAT_DESIGN.md)・[処理負荷](PERFORMANCE_GUIDELINES.md) |
| 感情・状態 | [ココロ](KOKORO_SYSTEM_DESIGN.md) |

## 次の担当に渡す文面

```text
https://github.com/KDK941007/BattleNetwork の最新 main を確認し、
AGENTS.md → AI_START_HERE.md → HANDOVER.md の順に読んでください。
引継ぎ後の差分を確認し、記録された次の作業を可能な範囲で進めてください。
非公開の復旧資料が添付されていれば、素材台帳で照合してから使ってください。
作業の区切りごとに進捗、検証結果、残件と次の一手を更新してください。
回答末尾に回答開始時刻（日本時間）を記載してください。
```
