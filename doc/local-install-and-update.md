# Sample Judge ローカル適用手順

## 目的

このドキュメントは、`Sample Judge` をローカルの VS Code 拡張として入れる手順と、変更後に再適用する手順をまとめたものです。

## 前提

- 作業ディレクトリ: `/home/mana/programs/auto-runner`
- VS Code の CLI (`code`) が使える
- Node.js / npm が入っている

## 初回セットアップ

依存を入れてビルドします。

```bash
npm install
npm run compile
```

テストを流します。

```bash
npm test
```

`VSIX` を作ります。

```bash
npx @vscode/vsce package --out sample-judge-local.vsix
```

ローカルの VS Code に install します。

```bash
code --install-extension /home/mana/programs/auto-runner/sample-judge-local.vsix --force
```

## 変更後の再適用

ソースを変更したあと、次の順で反映します。

1. ビルド

```bash
npm run compile
```

2. テスト

```bash
npm test
```

3. `VSIX` を再生成

```bash
npx @vscode/vsce package --out sample-judge-local.vsix
```

4. 拡張を再インストール

```bash
code --install-extension /home/mana/programs/auto-runner/sample-judge-local.vsix --force
```

5. VS Code をリロード

コマンドパレットで次を実行します。

```text
Developer: Reload Window
```

## 普段のローカル確認

通常の VS Code をこのワークスペースで開きます。

```bash
code /home/mana/programs/auto-runner /home/mana/programs/auto-runner/abc001/a/main.py
```

確認ポイント:

- 拡張一覧に `Sample Judge` が出る
- コマンドパレットから `Sample Judge: Open` を実行すると右ペインに preview が開く
- `abc001/a/main.py` を保存すると preview が更新される
- `Run Now` で再実行できる
- `stderr` が別領域で見える

## 開発ホストで確認したい場合

拡張開発ホストを起動します。

```bash
npm run manual:extension
```

`.vscode/launch.json` があるので、VS Code から `Run Sample Judge Extension` を実行しても確認できます。

## インストール済み確認

```bash
code --list-extensions --show-versions | rg sample-judge
```

期待値の例:

```text
manabeai.sample-judge@0.0.1
```

## アンインストール

```bash
code --uninstall-extension manabeai.sample-judge
```

## トラブルシュート

### 拡張一覧に出ない

- `code --install-extension ... --force` を再実行
- VS Code で `Developer: Reload Window`
- `code --list-extensions --show-versions | rg sample-judge` で install 状態を確認

### 保存しても結果が出ない

- `npm run compile` と `npm test` が通っているか確認
- 対象ファイルが `main.rs` / `main.py` / `main.cpp` か確認
- `autoRunner.watch.targets` が今のファイル構成に合っているか確認
- `autoRunner.tests` のディレクトリと input/output 規則が今のプロジェクトに合っているか確認

### `VSIX` 生成で warning が出る

ローカル install だけなら warning が出ても即ブロッカーではありません。
ただし Marketplace 公開を考えるなら `repository` などの manifest 情報を整えます。
