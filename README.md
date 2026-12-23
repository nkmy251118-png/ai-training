# タスクボード

Trello風のシンプルなタスク管理アプリです。
「未着手」「進行中」「完了」の3つのリストでタスクを管理できます。

> **プロトタイプ（画面イメージの認識合わせ用）**：`prototype/index.html` を Chrome で開くと、[画面設計](docs/03_screen-design.md) どおりのモックを触れます。データはダミーで、リロードすると元に戻ります。URL の末尾に `?error=load` または `?error=save` を付けると、エラーメッセージ（M-04 / M-03）の表示を確認できます。

> **第2版を開発中です**：フロントエンド（React）・バックエンド（Java + Spring Boot）・DB（PostgreSQL）の構成に作り替えています（[システム構成](docs/06_architecture.md)）。今は、DB のタスクをボード画面に表示するところまでできています（追加・編集・削除・移動はこれから）。「バックエンドの開発環境」と「フロントエンドの開発環境」以外の節は、第1版（`index.html`）の説明です。

## バックエンドの開発環境
macOS（Apple Silicon）での手順です。

### 必要なもの
| 道具 | バージョン | 入れ方 |
|---|---|---|
| Homebrew | 最新 | [brew.sh](https://brew.sh/) の手順どおり |
| Java | 25（LTS） | `brew install openjdk@25` |
| Docker Desktop | 最新 | [公式サイト](https://www.docker.com/products/docker-desktop/) からインストールし、アプリを起動しておく |

Gradle はインストール不要です（`backend/gradlew` を使うと、Gradle 9.3.1 が自動でダウンロードされます）。Spring Boot は 4.2 を使っています（`backend/build.gradle`）。設定ファイルは `backend/src/main/resources/application.yml` です。

PostgreSQL は Docker で動かします（プロジェクトのルートの `docker-compose.yml`）。講座の環境に合わせて 17 を使い、5432 番ポートで接続します（[システム構成](docs/06_architecture.md)の「技術スタック」）。

> Homebrew 版の PostgreSQL（`postgresql@18` など）が動いていると、5432 番ポートがぶつかって Docker 側が起動できません。`brew services stop postgresql@18` で止めておいてください（止めるだけで、Homebrew 版のデータは消えません）。

### はじめの準備（1回だけ）
1. Java にパスを通す（`~/.zprofile` に追記し、ターミナルを開き直す）
   ```
   export JAVA_HOME="/opt/homebrew/opt/openjdk@25"
   export PATH="$JAVA_HOME/bin:$PATH"
   ```
2. 接続情報のファイルを作る（`.env` は Git に含めません）
   ```
   cd backend
   cp .env.example .env
   ```
   `.env` を開き、`DB_PASSWORD=` の後ろに自分で決めたパスワードを書く
3. PostgreSQL（Docker）を起動する（プロジェクトのルートで実行）
   ```
   cd ..
   docker compose up -d
   ```
   初回の起動で、`backend/.env` の `DB_USERNAME` / `DB_PASSWORD` のユーザーと、DB `taskboard` が作られます。Docker Desktop が起動していれば、パソコンを再起動したあとも自動で立ち上がります。

テーブルの作成と初期データ（リスト3件）の登録は、バックエンドを起動したときに Flyway が自動で行います（`backend/src/main/resources/db/migration/`）。

### DB（Docker）の操作
プロジェクトのルート（`docker-compose.yml` があるフォルダ）で実行します。

| やりたいこと | コマンド |
|---|---|
| DB を起動する | `docker compose up -d` |
| DB を止める | `docker compose down`（データは残る） |
| DB の中を見る | `docker compose exec db psql -U taskboard_app -d taskboard` |
| データを全部消して作り直す | `docker compose down -v` → `docker compose up -d`（`backend/.env` のユーザー名・パスワードを変えたときも、この手順が必要） |

### 起動・テスト
`backend/` で実行します。

| やりたいこと | コマンド |
|---|---|
| サーバーを起動する（開発用） | `./gradlew bootRun --args='--spring.profiles.active=dev'`（`http://localhost:8080` で起動。止めるときは Ctrl + C） |
| サーバーを起動する（テストデータなし） | `./gradlew bootRun` |
| テストを実行する | `./gradlew test`（DB（Docker）が起動している必要があります） |
| ビルドする | `./gradlew build`（テストも実行される。できたファイルは `build/libs/`） |

開発用（dev プロファイル）で起動すると、起動のたびに tasks テーブルがテストデータ8件の状態に戻ります（`backend/src/main/resources/db/dev/data.sql`）。dev を付けずに起動したときや、テストを実行したときは、テストデータは入りません。

### API を試す
開発用でサーバーを起動したあと、別のターミナルで実行します。

| やりたいこと | コマンド |
|---|---|
| タスクをすべて取得する | `curl http://localhost:8080/api/tasks` |
| タスクを1件取得する | `curl http://localhost:8080/api/tasks/1`（ないときは 404） |
| ステータスを指定して取得する | `curl http://localhost:8080/api/tasks/status/todo`（`todo` / `in_progress` / `done`。それ以外は 400） |

## フロントエンドの開発環境
React・TypeScript・Vite を使います。バージョンは `frontend/package.json` を見てください。

### はじめの準備（1回だけ）
1. Node.js 26（LTS）を入れる
   ```
   brew install node
   ```
   `node -v` で `v26` から始まる番号が出れば使えます。
2. ライブラリを入れる
   ```
   cd frontend
   npm install
   ```

### 起動・ビルド
先に「バックエンドの開発環境」の手順で、DB とサーバー（開発用）を起動しておきます。そのあと、別のターミナルを開き、`frontend/` で実行します。

| やりたいこと | コマンド |
|---|---|
| 画面を起動する | `npm run dev`（Chrome で `http://localhost:5173` を開く。止めるときは Ctrl + C） |
| ビルドする | `npm run build`（型のチェックも行う。できたファイルは `dist/`） |

「データを読み込めませんでした」と出たときは、バックエンドが起動しているか確認し、画面を再読み込みしてください。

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
