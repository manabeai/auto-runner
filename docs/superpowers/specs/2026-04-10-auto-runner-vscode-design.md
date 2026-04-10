# Sample Judge VS Code Plugin Design

## Goal

競技プログラミング用の VS Code プラグインを作る。
ユーザーが `main.rs`、`main.py`、`main.cpp` を保存した時点で、その問題ディレクトリ内の `tests` を自動実行し、最後に保存したファイルに対応する最新結果を専用 Viewer に反映する。

最初の対象は Rust、Python、C++ の 3 言語とする。
ただし VS Code 拡張本体は言語ごとの実装詳細に深入りせず、標準入出力とデバッグ出力を扱う共通インタフェースでポリモーフィックに構成する。

## Non-Goals

- 複数問題を一覧で切り替える UI
- 実行履歴の永続保存
- 提出サイトとの連携
- 言語ごとの高度な最適化や専用 UI
- 大規模な設定画面

## User Experience

### Primary flow

1. ユーザーが問題ディレクトリ内の `main.rs`、`main.py`、`main.cpp` のいずれかを編集する
2. 保存すると、拡張が短いデバウンス後にその問題ディレクトリを解決する
3. `tests` ディレクトリ内のテストケースを収集し、言語に対応する runner adapter が順次実行する
4. Viewer は「最後に保存したファイル」の最新結果だけを表示する
5. 各テストケースについて `stdout` を解答、`stderr` をデバッグ出力として分離表示する

### Manual flow

- `Run Now` ボタンから同じ実行パイプラインを手動起動できる
- 自動実行が有効なままでも、必要に応じて再実行できる

## Architecture

構成は以下の 3 層に分ける。

### 1. Watch / Orchestrator layer

- VS Code の保存イベントを受け取る
- 保存対象がサポート対象ファイルかを判定する
- 対象問題ディレクトリを解決する
- 実行ジョブをキューイングし、古いジョブを stale 扱いにする
- Viewer に流す正規化済みの実行結果を組み立てる

### 2. Runner adapter layer

- Rust、Python、C++ ごとに adapter を持つ
- 各 adapter は build / run の手順を隠蔽する
- Orchestrator からは共通契約で呼び出す
- 実行結果として `stdout`、`stderr`、`exitCode`、`durationMs` を返す

### 3. Viewer state / UI layer

- 最後に保存したファイルに対応する最新結果だけを保持する
- 実行中、成功、失敗、空状態を描画する
- テストケースごとの結果カードを描画する

## Core Data Model

### Run target

- `sourceFile`: 保存された `main.rs` / `main.py` / `main.cpp`
- `problemDir`: 実行対象の問題ディレクトリ
- `language`: Rust / Python / C++

### Test case result

- `name`: ケース識別子
- `input`: 入力
- `expected`: 期待値
- `stdout`: 実際の標準出力
- `stderr`: 実際の標準エラー出力
- `exitCode`: 終了コード
- `durationMs`: 実行時間
- `status`: passed / failed / runtime_error / skipped

### Run result

- `target`: 実行対象
- `startedAt`
- `finishedAt`
- `summary`: passed / total / build status
- `cases`: テストケース結果の配列
- `kind`: success / build_error / env_error / no_tests

## File and Test Discovery

最初のバージョンでは、保存された `main.rs`、`main.py`、`main.cpp` を起点に、そのファイルを含むディレクトリを問題ディレクトリとみなす。

問題ディレクトリ配下に `tests` ディレクトリがある前提とし、その中からテストケースを収集する。
テストケースの詳細なファイル命名規則は実装時に決めるが、少なくともケースごとに入力と期待値が解決できることを要件にする。

`tests` が存在しない、またはケースが見つからない場合は、Viewer に空状態として明示する。

## Runner Interface

VS Code 拡張本体は言語差分に深入りせず、以下のインタフェースで各 adapter を扱う。

- `canHandle(sourceFile)`
- `prepare(problemDir, sourceFile)`
- `runCase(problemDir, testCase)`
- `dispose()` optional

Adapter は以下の責務を持つ。

- 実行に必要なコマンドを解決する
- build が必要なら事前に build を行う
- 各テストケースに対して標準入力を渡して実行する
- 標準出力と標準エラーを分離して返す

`stdout` は解答、`stderr` はデバッグ出力として UI で固定表示する。
このルールは全言語共通とする。

## Execution Flow

### Auto run

- 保存イベントを受けたら短いデバウンスを入れる
- 同一対象で実行中に再保存が来た場合、古い実行結果は stale 扱いにする
- Viewer には常に最新の保存対象の最新ジョブ結果だけを表示する

### Manual run

- `Run Now` でも同じ実行パイプラインを通す
- 実行トリガーだけが異なり、結果処理は共通とする

## Viewer Design

Viewer は一覧画面を持たず、「最後に保存したファイルの最新結果」だけを見せる専用画面にする。

### Header

- 対象ファイルパス
- 最終実行時刻
- `Passed x / y`
- `Auto Run` の On / Off
- `Run Now` ボタン

### Body

テストケースを縦積みのカードで表示する。
各カードには以下を表示する。

- ケース名
- 入力
- 期待値
- 実際の出力
- `stderr`
- 実行時間
- 終了ステータス

### Behavior

- 既定では要約表示
- 失敗ケースは自動展開
- `stderr` は折りたたみ可能な専用領域で表示
- `expected` と `stdout` の差分は視認しやすく強調する

## Error Handling

失敗は 3 種類に分けて扱う。

### Build error

- ケース実行前に起きる失敗
- Header 付近に強く表示する
- ケース一覧より優先して原因を見せる

### Runtime / Test failure

- ケース単位で表示する
- `expected` と `stdout` の差分、および `stderr` を確認できる

### Environment / Config error

- adapter 設定や実行コマンド解決の失敗
- コード側の失敗と分けて別枠で表示する

## Initial Scope

最初のリリースに含めるもの:

- Rust / Python / C++ の 3 adapter
- 保存時自動実行
- `Run Now`
- 最後に保存したファイルへの追従
- テストケース縦積み Viewer
- `stdout` / `stderr` 分離表示
- build error / runtime failure / env error / no tests の状態表示

後回しにするもの:

- 複数問題の一覧
- 実行履歴
- 複雑な設定 UI
- 提出サイト連携
- 言語別の高度なチューニング

## Open Decisions for Implementation Plan

実装計画に入る前に、以下は実装時に具体化する。

- `tests` ディレクトリのケース命名規則
- 各言語 adapter の実行コマンド解決方法
- 実行の並列度とタイムアウト方針
- diff 表示の具体的な UI 表現

## Recommendation

この設計では、競技プログラミングで重要な「保存したらすぐ結果が見える」「失敗ケースとデバッグ出力をすぐ切り分けられる」を最優先にしている。
一覧や履歴よりも、最後に触った問題のフィードバック速度と見やすさに集中する。
