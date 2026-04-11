# Sample Judge Config Profiles Design

## Goal

Sample Judge の実行方式を、言語ごとの runner class 中心の構成から、`settings.json` ベースの profile 解決方式へ移行する。

拡張本体は default profiles を内蔵しつつ、ユーザーが VS Code の `settings.json` から profile を上書きまたは追加できるようにする。
優先順位は次の通りとする。

1. 拡張内の default profiles
2. `autoRunner.profiles.defaultsEnabled`
3. `autoRunner.profiles.overrides`

## Why This Change

現在の構成は Rust / Python / C++ ごとに runner 実装を分けているが、本質的に拡張が必要としているのは以下の責務だけである。

- 保存対象から問題ディレクトリを解決する
- `tests` からケースを読む
- `stdin/stdout/stderr` を扱う
- build と run のコマンドを実行する

この責務に対して言語ごとの class を増やすより、`match + build + run + cwd + env + timeout` を持つ profile を解決して実行する方が自然で、将来の拡張にも強い。

## Non-Goals

- 独自のワークスペース設定ファイルを追加する
- 言語ごとの custom UI を増やす
- 提出サイト連携や判定ロジックの高度化
- 今すぐ全ての実行方法を GUI から編集可能にすること

## User Experience

### Default behavior

拡張はインストール直後から、内蔵 default profiles により `main.py`、`main.rs`、`main.cpp` をそのまま実行できる。

### Override behavior

ユーザーは VS Code の `settings.json` で以下を設定できる。

- default profiles を有効のまま一部だけ差し替える
- 新しい profile を追加する
- default profiles を無効化し、完全に自前の profiles のみで動かす

### Expected usage examples

```json
{
  "autoRunner.profiles.defaultsEnabled": true,
  "autoRunner.profiles.overrides": [
    {
      "name": "python",
      "match": ["**/main.py"],
      "run": "python {{fileName}}",
      "cwd": "{{dir}}"
    },
    {
      "name": "go",
      "match": ["**/main.go"],
      "run": "go run {{fileName}}",
      "cwd": "{{dir}}"
    }
  ]
}
```

## Profile Schema

各 profile は最低限次の項目を持つ。

- `name`: profile 名。同名は override 対象
- `match`: glob 配列。保存ファイルに対する一致条件
- `build`: optional。事前 build コマンド
- `run`: required。実行コマンド
- `cwd`: optional。作業ディレクトリ
- `env`: optional。追加環境変数
- `timeoutMs`: optional。実行タイムアウト

### Template variables

テンプレート展開は最初のバージョンでは次に限定する。

- `{{file}}`: 保存ファイルの絶対パス
- `{{fileName}}`: `main.py` のようなファイル名
- `{{dir}}`: 問題ディレクトリの絶対パス
- `{{problemName}}`: 問題ディレクトリ名。たとえば `abc001/a` なら `a`

### Problem directory resolution

- 各 profile は `problemDirTemplate` を optional で持てる
- 未指定時は `{{dir}}` を使う
- 保存ファイルに `match` した profile が、そのまま問題ディレクトリ解決も担当する

### Default profiles

拡張内の default profiles は最初は次の 3 つを持つ。

```json
[
  {
    "name": "python",
    "match": ["**/main.py"],
    "run": "python3 {{fileName}}",
    "cwd": "{{dir}}",
    "problemDirTemplate": "{{dir}}"
  },
  {
    "name": "rust",
    "match": ["**/main.rs"],
    "run": "cargo run --quiet --bin {{problemName}}",
    "cwd": "{{dir}}",
    "problemDirTemplate": "{{dir}}"
  },
  {
    "name": "cpp",
    "match": ["**/main.cpp"],
    "build": "g++ -std=c++20 -O2 {{fileName}} -o .sample-judge-bin/main",
    "run": ".sample-judge-bin/main",
    "cwd": "{{dir}}",
    "problemDirTemplate": "{{dir}}"
  }
]
```

## Settings Merge Rules

設定の merge は次のルールで行う。

### `autoRunner.profiles.defaultsEnabled`

- `true` のとき: default profiles をベースにする
- `false` のとき: default profiles を無効化する

### `autoRunner.profiles.overrides`

- profile 配列として扱う
- `name` が default と一致する場合はその profile を上書きする
- 一致しない `name` は追加する
- 結果として得られた profile 配列を上から順に評価し、最初に `match` したものを採用する

## Architecture

実行系の中心を、言語別 runner registry から profile 解決方式へ置き換える。

### 1. SettingsLoader

- VS Code 設定から `defaultsEnabled` と `overrides` を読む
- default profiles と merge して実行可能な profile 配列を返す

### 2. ProfileResolver

- 保存ファイルパスに対して glob を評価する
- 最初に一致した profile を返す
- 一致がなければ `undefined` を返す

### 3. TemplateResolver

- profile 内の `build`, `run`, `cwd`, `env` をテンプレート展開する
- `file`, `fileName`, `dir`, `problemName` を埋める

### 4. CommandProfileRunner

- resolved profile を受け取る
- `build` があれば先に実行する
- その後 `run` を実行する
- `stdout/stderr/exitCode/durationMs` を返す

### 5. Orchestrator integration

- orchestrator は `profileName` と resolved profile を見る
- publish state、Viewer、`tests` の流れは維持する

### 6. Problem directory integration

- 保存ファイルの判定は `profiles.match` だけで行う
- 問題ディレクトリ解決は、選ばれた profile の `problemDirTemplate` を使う
- `problemDirTemplate` が無い場合は `{{dir}}` を使う

## Migration Strategy

一気に削るのではなく、以下の順で移行する。

1. profile schema と default profiles を導入する
2. profile 解決とテンプレート展開を実装する
3. `CommandProfileRunner` を追加する
4. orchestrator を profile ベースに差し替える
5. 既存の `python/rust/cpp runner` と registry を削除する

この順なら、途中の段階でも挙動確認がしやすい。

## Error Handling

profile 解決方式でも、エラーは既存の orchestrator state に合わせて閉じる。

- profile が見つからない: 実行しない
- `build` 失敗: `error stage=prepare`
- `run` 失敗: `error stage=run`
- `tests` 不在: `no_tests`
- command テンプレート展開失敗: `error stage=prepare`

## Testing Strategy

最低限、次のテストを追加する。

- default profiles が正しく読み込まれる
- `defaultsEnabled=false` で default が無効化される
- `overrides` が `name` ベースで上書きされる
- `match` が最初に一致した profile を返す
- template 変数が期待通り展開される
- `CommandProfileRunner` が `build` と `run` を順に実行する
- Rust / Python / C++ の default profiles が現行 fixture に対して解決できる

## Recommendation

この変更では、Sample Judge の本質を「言語対応」から「profile 解決 + command 実行」へ整理し直す。
これにより、拡張本体の責務は軽くなり、ユーザーは `settings.json` を通して任意の言語や実行方式を扱えるようになる。
