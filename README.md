# タスクボード

Trello風のシンプルなタスク管理アプリです。
「未着手」「進行中」「完了」の3つのリストでタスクを管理できます。

> **プロトタイプ（画面イメージの認識合わせ用）**：`prototype/index.html` を Chrome で開くと、[画面設計](docs/03_screen-design.md) どおりのモックを触れます。データはダミーで、リロードすると元に戻ります。URL の末尾に `?error=load` または `?error=save` を付けると、エラーメッセージ（M-04 / M-03）の表示を確認できます。

> **第2版を開発中です**：フロントエンド（React）・バックエンド（Java + Spring Boot）・DB（PostgreSQL）の構成に作り替えています（[システム構成](docs/06_architecture.md)）。下の「バックエンドの開発環境」以外の節は、第1版（`index.html`）の説明です。

## バックエンドの開発環境
macOS（Apple Silicon）での手順です。

### 必要なもの
| 道具 | バージョン | 入れ方 |
|---|---|---|
| Homebrew | 最新 | [brew.sh](https://brew.sh/) の手順どおり |
| Java | 25（LTS） | `brew install openjdk@25` |
| PostgreSQL | 18 | `brew install postgresql@18` |

Gradle はインストール不要です（`backend/gradlew` を使うと、Gradle 9.3.1 が自動でダウンロードされます）。Spring Boot は 4.2 を使っています（`backend/build.gradle`）。設定ファイルは `backend/src/main/resources/application.yml` です。

PostgreSQL は、最新版（19）ではなく、Flyway が動作を検証済みの 18 を使います（[システム構成](docs/06_architecture.md)の「技術スタック」）。

### はじめの準備（1回だけ）
1. Java にパスを通す（`~/.zprofile` に追記し、ターミナルを開き直す）
   ```
   export JAVA_HOME="/opt/homebrew/opt/openjdk@25"
   export PATH="$JAVA_HOME/bin:$PATH"
   ```
2. PostgreSQL を起動する（パソコンを起動したときにも自動で立ち上がる）
   ```
   brew services start postgresql@18
   ```
3. アプリ専用の DB ユーザーと DB を作る（`<パスワード>` は自分で決める）
   ```
   psql -d postgres
   CREATE ROLE taskboard_app LOGIN PASSWORD '<パスワード>';
   CREATE DATABASE taskboard OWNER taskboard_app ENCODING 'UTF8';
   REVOKE CONNECT ON DATABASE taskboard FROM PUBLIC;
   GRANT CONNECT ON DATABASE taskboard TO taskboard_app;
   \q
   ```
4. 接続情報のファイルを作る（`.env` は Git に含めません）
   ```
   cd backend
   cp .env.example .env
   ```
   `.env` を開き、`DB_PASSWORD=` の後ろに 3. のパスワードを書く

テーブルの作成と初期データ（リスト3件）の登録は、起動したときに Flyway が自動で行います（`backend/src/main/resources/db/migration/`）。

### 起動・テスト
`backend/` で実行します。

| やりたいこと | コマンド |
|---|---|
| サーバーを起動する | `./gradlew bootRun`（`http://localhost:8080` で起動。止めるときは Ctrl + C） |
| テストを実行する | `./gradlew test`（PostgreSQL が起動している必要があります） |
| ビルドする | `./gradlew build`（テストも実行される。できたファイルは `build/libs/`） |

## 使い方

### 起動
`index.html` を Google Chrome で開くだけで使えます。インストールやサーバーは必要ありません。

### 操作
| やりたいこと | 操作 |
|---|---|
| カードを追加する | リストの下の「+ カードを追加」を押し、内容を入力して「保存」 |
| カードを編集する | カードをクリックし、内容を変更して「保存」 |
| カードを削除する | カードをクリックし、「削除」→ 確認メッセージで「OK」 |
| カードを移動する | カードをドラッグして、別のリストの上で離す（移動先のリストの一番下に入ります） |

カードには「タイトル（必須・100文字まで）」「説明文」「優先度（高・中・低）」「期限」を設定できます。

## 機能
- 3つのリスト（未着手・進行中・完了）とカードの表示
- カードの追加・編集・削除
- ドラッグ&ドロップでのカードの移動
- 自動保存（ブラウザを閉じてもデータが残ります）

## 注意
- データはブラウザの localStorage に保存されます。同じパソコン・同じブラウザでのみデータが残ります。
- 動作確認は、パソコンの最新版 Google Chrome で行っています。

## 使用技術
- HTML / CSS / JavaScript（ライブラリやフレームワークは使っていません）

## ファイル構成
```
├── index.html        画面の構造
├── style.css         見た目
├── script.js         動作・データ保存
├── README.md         アプリの説明・使い方（本書）
└── REQUIREMENTS.md   要件定義書
```
