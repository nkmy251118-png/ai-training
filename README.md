# タスクボード

Trello風のシンプルなタスク管理アプリです。
「未着手」「進行中」「完了」の3つのリストでタスクを管理します。自分のパソコンの中だけで動かします。

スクールの課題として、要件定義から設計・実装までを学ぶために作っています。要件は [要件定義書](REQUIREMENTS.md)、設計は [設計資料](#設計資料) を見てください。

## このリポジトリに入っているもの
現在開発しているのは **第2版** です。以前に作ったものも残しています。

| 種類 | 場所 | 内容 | データの保存先 |
|---|---|---|---|
| **第2版（現在の実装）** | `frontend/`・`backend/` | React + Spring Boot + PostgreSQL。開発中 | PostgreSQL |
| プロトタイプ | `prototype/` | 第2版の画面イメージを確かめるためのモック。完成したときの操作を試せる | なし（ダミーデータ。再読み込みで元に戻る） |
| 第1版 | ルートの `index.html`・`style.css`・`script.js` | HTML / CSS / JavaScript だけで作った最初の版 | ブラウザの localStorage |

以下は第2版の説明です。プロトタイプと第1版は [以前の版を使う](#以前の版を使う) にまとめています。

## 実装状況（第2版）
今は、**DB のタスクを読み込み、ボード画面に表示する** ところまでできています。画面からの追加・編集・削除・移動はまだできません。

| No | 機能 | 状況 |
|---|---|---|
| F-01 | ボード表示 | 実装済み（下の補足を参照） |
| F-02 | カード追加 | 未実装 |
| F-03 | カード編集 | 未実装 |
| F-04 | カード削除 | 未実装 |
| F-05 | カード移動 | 未実装 |
| F-06 | データ保存 | 未実装 |
| F-07 | カードの並べ替え | 未実装 |

各機能の内容は [機能要件](docs/01_functional-requirements.md) にあります。

できること
- 画面を開くと、すべてのタスクを「未着手」「進行中」「完了」の3列に分け、枚数と一緒に表示する
- カードに、タイトル・説明文（2行まで）・優先度・期限を表示する。空の項目は表示しない
- 読み込みに失敗したときは、メッセージを表示する

補足：設計ではリストとカードの一覧を取得する API（`GET /api/lists`）を使いますが、まだないため、タスクの読み取り API（`GET /api/tasks`）で表示しています（[API設計](docs/05_api-design.md)）。

## 使用技術
| 層 | 技術 |
|---|---|
| フロントエンド | React 19.3、TypeScript 7.1、Vite 8.4（Node.js 26 で動かす） |
| バックエンド | Java 25、Spring Boot 4.2（Spring Data JPA、Flyway）、Gradle 9.3.1 |
| DB | PostgreSQL 17（Docker） |

詳しいバージョンと選んだ理由は、[システム構成・技術スタック](docs/06_architecture.md) の「3. 技術スタック」にあります。

開発中は、次のようにつながります。

```mermaid
flowchart LR
    BR["ブラウザ<br>（Google Chrome）"] --> VITE["フロントエンド（Vite）<br>localhost:5173"]
    VITE -->|"/api を転送"| BE["バックエンド（Spring Boot）<br>localhost:8080"]
    BE --> DB[("DB（PostgreSQL）<br>localhost:5432")]
```

## 環境構築（はじめの1回だけ）
macOS（Apple Silicon）での手順です。

### 1. 必要なものを入れる
| 道具 | バージョン | 入れ方 |
|---|---|---|
| Homebrew | 最新 | [brew.sh](https://brew.sh/) の手順どおり |
| Java | 25（LTS） | `brew install openjdk@25` |
| Node.js | 26（LTS） | `brew install node`（`node -v` で `v26` から始まる番号が出れば使えます） |
| Docker Desktop | 最新 | [公式サイト](https://www.docker.com/products/docker-desktop/) からインストールし、アプリを起動しておく |
| Google Chrome | 最新 | 動作確認に使うブラウザ |

Gradle のインストールは不要です（`backend/gradlew` が自動でダウンロードします）。

Java は、パスも通します。`~/.zprofile` に次の2行を書き、ターミナルを開き直してください。
```
export JAVA_HOME="/opt/homebrew/opt/openjdk@25"
export PATH="$JAVA_HOME/bin:$PATH"
```

### 2. リポジトリを取得する
```
git clone https://github.com/nkmy251118-png/ai-training.git
cd ai-training
```
以下の手順は、このフォルダ（プロジェクトのルート）から始めます。

### 3. DB の接続情報を作る
```
cp backend/.env.example backend/.env
```
`backend/.env` を開き、`DB_PASSWORD=` の後ろに自分で決めたパスワードを書きます。`.env` は Git に含めません。

### 4. DB を起動する
```
docker compose up -d
```
初回の起動で、`backend/.env` に書いたユーザーと、DB `taskboard` が作られます。テーブルは、バックエンドを起動したときに Flyway が自動で作ります。

### 5. フロントエンドのライブラリを入れる
```
cd frontend
npm install
```

## 起動方法
DB、バックエンド、フロントエンドの順に起動します。ターミナルを2つ使い、どちらもプロジェクトのルートから始めます。

1. DB を起動する（すでに起動していれば、そのままで構いません）
   ```
   docker compose up -d
   ```
2. 1つ目のターミナルで、バックエンドを起動する
   ```
   cd backend
   ./gradlew bootRun --args='--spring.profiles.active=dev'
   ```
   `Started TaskboardApplication` と出たら起動完了です。
3. 2つ目のターミナルで、フロントエンドを起動する
   ```
   cd frontend
   npm run dev
   ```
4. Chrome で <http://localhost:5173> を開く。テストデータ8件が表示されます

止めるときは、それぞれのターミナルで Ctrl + C を押します。

> **データが元に戻ることに注意**：手順2のように開発用（dev プロファイル）で起動すると、起動のたびに `tasks` テーブルがテストデータ8件に戻ります。追加したデータを残したいときは、`--args=...` を付けずに `./gradlew bootRun` で起動してください。

### ポート番号
| サーバー | ポート |
|---|---|
| フロントエンド | 5173 |
| バックエンド | 8080 |
| DB | 5432 |

フロントエンドとバックエンドは、必ずこの番号で動かします（画面から API への転送先が決まっているため）。

Claude Code を使うときは、「サーバーを起動して」と頼むか `/start-servers` と入力すると、ポートを空けるところから起動の確認まで行います。

### 困ったとき
| 症状 | 対処 |
|---|---|
| 「データを読み込めませんでした」と表示される | バックエンドが起動しているか確認し、画面を再読み込みする |
| 5173 番や 8080 番が使用中で起動できない | `bash .claude/skills/start-servers/scripts/free_ports.sh` で空ける（この2つの番号を使っているものを、確認なしで止めます） |
| 5432 番が使用中で DB を起動できない | Homebrew 版の PostgreSQL が動いていれば止める（例：`brew services stop postgresql@18`。データは消えません） |
| `npm` や `java` が見つからない | ターミナルを開き直す。`java` は「環境構築」のパスの設定も確認する |

## 開発で使うコマンド
### フロントエンド（`frontend/` で実行）
| やりたいこと | コマンド |
|---|---|
| ビルドする | `npm run build`（型のチェックも行う。できたファイルは `dist/`） |

ビルドした画面をバックエンドから配信する仕組みは、まだありません。

### バックエンド（`backend/` で実行）
| やりたいこと | コマンド |
|---|---|
| テストを実行する | `./gradlew test`（DB が起動している必要があります） |
| ビルドする | `./gradlew build`（テストも実行される。できたファイルは `build/libs/`） |

### DB（プロジェクトのルートで実行）
| やりたいこと | コマンド |
|---|---|
| DB を止める | `docker compose down`（データは残る） |
| DB の中を見る | `docker compose exec db psql -U taskboard_app -d taskboard` |
| データを全部消して作り直す | `docker compose down -v` → `docker compose up -d`（`backend/.env` のユーザー名・パスワードを変えたときも、この手順が必要） |

バックアップの手順は、まだ用意していません。

### API を試す
バックエンドを起動したあと、別のターミナルで実行します。

| やりたいこと | コマンド |
|---|---|
| タスクをすべて取得する | `curl http://localhost:8080/api/tasks` |
| タスクを1件取得する | `curl http://localhost:8080/api/tasks/1`（ないときは 404） |
| ステータスを指定して取得する | `curl http://localhost:8080/api/tasks/status/todo`（`todo` / `in_progress` / `done`。それ以外は 400） |

## ファイル構成
```
├── frontend/            第2版のフロントエンド（React + Vite）
│   └── src/
│       ├── App.tsx      ボード画面全体（データの取得と、3列への振り分け）
│       ├── api.ts       API の呼び出し
│       ├── types.ts     データの型
│       ├── components/  画面の部品（リスト、カード）
│       └── App.css      見た目
├── backend/             第2版のバックエンド（Spring Boot）
│   └── src/main/
│       ├── java/        プログラム（controller・service・repository・entity・config）
│       └── resources/   設定ファイル、テーブルを作る SQL、テストデータ
├── docker-compose.yml   DB（PostgreSQL）の設定
├── docs/                設計資料
├── REQUIREMENTS.md      要件定義書
├── CLAUDE.md・.claude/  Claude Code のルールと設定
├── prototype/           プロトタイプ
└── index.html・style.css・script.js   第1版
```

## 設計資料
| 資料 | 内容 |
|---|---|
| [要件定義書](REQUIREMENTS.md) | 目的、対象範囲、要件の概要、改訂履歴 |
| [機能要件](docs/01_functional-requirements.md) | ユースケース、機能一覧、入力チェック |
| [非機能要件](docs/02_non-functional-requirements.md) | 動作環境、性能、セキュリティなど |
| [画面設計](docs/03_screen-design.md) | 画面のレイアウト、項目、メッセージ |
| [DB設計](docs/04_database-design.md) | ER図、テーブル定義 |
| [API設計](docs/05_api-design.md) | API の一覧と内容 |
| [システム構成・技術スタック](docs/06_architecture.md) | 構成図、使用技術とバージョン、データの流れ |

## 以前の版を使う
どちらも、ファイルを Chrome で開くだけで使えます。インストールやサーバーは必要ありません。第2版とデータはつながっていません。

### プロトタイプ
`prototype/index.html` を開くと、[画面設計](docs/03_screen-design.md) どおりのモックを触れます。第2版でまだ実装していない、カードの追加・編集・削除・移動・並べ替えも試せます。

データはダミーで、再読み込みすると元に戻ります。URL の末尾に `?error=load` または `?error=save` を付けると、エラーメッセージ（M-04 / M-03）の表示を確認できます。

### 第1版
ルートの `index.html` を開きます。データはブラウザの localStorage に保存され、同じパソコン・同じブラウザでのみ残ります。

| やりたいこと | 操作 |
|---|---|
| カードを追加する | リストの下の「+ カードを追加」を押し、内容を入力して「保存」 |
| カードを編集する | カードをクリックし、内容を変更して「保存」 |
| カードを削除する | カードをクリックし、「削除」→ 確認メッセージで「OK」 |
| カードを移動する | カードをドラッグして、別のリストの上で離す（移動先のリストの一番下に入ります） |

カードには「タイトル（必須・100文字まで）」「説明文」「優先度（高・中・低）」「期限」を設定できます。

## 注意
- パスワードや個人情報などの重要な情報は、タスクに入力しないでください
- 自分のパソコンからだけ使えます。同じ Wi-Fi のほかの端末からは接続できません
- 動作確認は、パソコンの最新版 Google Chrome で行っています
