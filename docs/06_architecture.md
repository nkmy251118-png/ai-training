# システム構成・技術スタック

> [要件定義書](../REQUIREMENTS.md) の詳細資料です。システムの構成、使う技術、ファイル構成、各層の間のデータの流れをまとめます。

---

## 1. 構成図

### 1.1 完成版（普段使うとき）
React をビルドしてできたファイルを Spring Boot から配信する。ブラウザで開くのは `http://localhost:8080` だけになる。

```mermaid
flowchart LR
    subgraph PC["自分のパソコン"]
        direction LR
        FE["フロントエンド<br>ブラウザ（Google Chrome）<br>React（ビルド済みのファイル）"]
        BE["バックエンド<br>APIサーバー<br>Java + Spring Boot"]
        DB[("DB<br>PostgreSQL")]
        FE <-->|"HTTP（JSON）<br>http://localhost:8080"| BE
        BE <-->|"SQL（JDBC）<br>DB接続用ユーザーで接続"| DB
    end
```

### 1.2 開発中
画面の変更をすぐ確かめられるよう、Vite の開発サーバーと Spring Boot を両方起動する。ブラウザで開くのは `http://localhost:5173` で、`/api` へのアクセスは Vite が Spring Boot に転送する（proxy）。

```mermaid
flowchart LR
    subgraph PC["自分のパソコン"]
        direction LR
        BR["ブラウザ<br>（Google Chrome）"]
        VITE["Vite 開発サーバー<br>http://localhost:5173<br>React の画面を配信"]
        BE["バックエンド<br>Spring Boot<br>http://localhost:8080"]
        DB[("DB<br>PostgreSQL")]
        BR <-->|"画面"| VITE
        VITE <-->|"/api を転送"| BE
        BE <-->|"SQL（JDBC）"| DB
    end
```

## 2. 各層の役割
| 層 | 役割 |
|---|---|
| フロントエンド | 画面を表示する。利用者の操作を受け取り、APIを呼び出す。APIから受け取った結果で画面を更新する |
| バックエンド | APIとして依頼を受け付け、入力内容をチェックし、DBを読み書きする。完成版では、ビルドしたフロントエンドのファイルも配信する |
| DB | リストとカードのデータを保存する |

- 完成版では、画面とAPIが同じアドレス（`http://localhost:8080`）になる。開発中も Vite の proxy を通すため、ブラウザから見ると同じアドレスになる。どちらの場合も、ブラウザの制限（CORS）の設定は不要である
- ブラウザから直接DBには接続しない。DBの接続情報（パスワードなど）をブラウザに渡さないためである

### 2.1 バックエンドの中の分け方
バックエンドは、役割ごとに次の3つに分ける。

| 部品 | 役割 |
|---|---|
| Controller | URLとメソッド（GET / POST など）を受け付け、リクエストのJSONを受け取り、レスポンスを返す。入力チェック（Bean Validation）もここで行う |
| Service | 処理の手順をまとめる。例：カードを移動するときに、移動元と移動先のリストの並び順を振り直す。複数のSQLを1つのトランザクションにまとめる |
| Repository | SQLを書き、DBを読み書きする |

## 3. 技術スタック
| 層 | 技術 | 用途・選んだ理由 |
|---|---|---|
| フロントエンド | React | 画面の部品（リスト、カード、入力画面）を作る |
| フロントエンド | TypeScript | APIでやり取りするデータの型を書き、項目名の間違いに早く気づけるようにする |
| フロントエンド | Vite | React の開発サーバーとビルドに使う |
| フロントエンド | Node.js（LTS版）・npm | Vite を動かすためだけに使う。アプリの実行には使わない |
| バックエンド | Java（LTS版） | バックエンドのプログラミング言語 |
| バックエンド | Spring Boot（Spring Web） | APIとファイルの配信 |
| バックエンド | Spring JDBC（JdbcClient） | SQLを書いてDBを読み書きする（リスト・カード） |
| バックエンド | Spring Data JPA（Hibernate） | タスク（tasks）の読み取り。学習のため講座の構成に合わせる |
| バックエンド | Bean Validation | バックエンドでの入力チェック |
| バックエンド | Flyway | テーブルの作成と初期データの登録を、SQLファイルで管理する |
| バックエンド | PostgreSQL JDBC ドライバ | Java から PostgreSQL に接続する |
| バックエンド | Gradle（Gradle Wrapper） | ライブラリの管理とビルド。`./gradlew` で動くため、Gradle のインストールは不要。講師の開発環境に合わせる |
| バックエンド | JUnit 6・MockMvc | APIのテスト（Spring Boot のテスト用スターターに含まれる） |
| DB | PostgreSQL | データの保存。バックアップは `pg_dump` で取る |

- バージョンは、実装を始めるときに最新の安定版（Java と Node.js は LTS 版）を確認して決め、下の表に書く。README.md には主なものだけを書く
- PostgreSQL は、講座の手順やコマンドをそのまま使えるよう、講座の環境に合わせたバージョンを使い、Docker で動かす。Flyway が動作を検証済みのバージョンであることも確認する（Flyway は、検証済みより新しいバージョンに接続すると、起動のたびに警告を出す）
- 決めたバージョンと、実際に使っているバージョン（2026年12月29日に確認）

  | 層 | 技術 | 決めたバージョン | 実際のバージョン | 決めている場所 |
  |---|---|---|---|---|
  | フロントエンド | Node.js | 26（LTS） | 26.15.1 | パソコンに入れたもの（Homebrew） |
  | フロントエンド | npm | Node.js に付属 | 11.21.3 | Node.js に付属 |
  | フロントエンド | React（react・react-dom） | 19.3 | 19.3.1 | `frontend/package.json` |
  | フロントエンド | TypeScript | 7.1 | 7.1.2 | `frontend/package.json` |
  | フロントエンド | Vite | 8.4 | 8.4.5 | `frontend/package.json` |
  | フロントエンド | @vitejs/plugin-react（Vite で React を使うためのプラグイン） | 6 | 6.4.0 | `frontend/package.json` |
  | バックエンド | Java（OpenJDK） | 25（LTS） | 25.0.5.1 | `backend/build.gradle`（25 を指定） |
  | バックエンド | Gradle | 9.3.1 | 9.3.1 | `backend/gradle/wrapper/gradle-wrapper.properties` |
  | バックエンド | Spring Boot | 4.2 | 4.2.0 | `backend/build.gradle` |
  | バックエンド | Spring Framework（Spring Web・Spring JDBC） | Spring Boot に合わせる | 7.1.0 | Spring Boot |
  | バックエンド | Spring Data JPA | Spring Boot に合わせる | 4.2.0 | Spring Boot |
  | バックエンド | Hibernate ORM | Spring Boot に合わせる | 7.4.15 | Spring Boot |
  | バックエンド | Hibernate Validator（Bean Validation） | Spring Boot に合わせる | 9.1.6 | Spring Boot |
  | バックエンド | Flyway | Spring Boot に合わせる | 12.11.0 | Spring Boot |
  | バックエンド | PostgreSQL JDBC ドライバ | Spring Boot に合わせる | 42.7.14 | Spring Boot |
  | バックエンド | JUnit | Spring Boot に合わせる | 6.1.3 | Spring Boot |
  | DB | PostgreSQL | 17 | 17.12 | `docker-compose.yml`（イメージ `postgres:17`） |

  - 「決めている場所」が Spring Boot のものは、`build.gradle` にバージョンを書かず、Spring Boot 4.2.0 が動作を確認した組み合わせをそのまま使う
  - フロントエンドのライブラリは、`frontend/package-lock.json` に実際のバージョンが記録される。同じバージョンを入れ直すときは `npm ci` を使う
  - 実際のバージョンは次のコマンドで確認できる
    - フロントエンド：`frontend/` で `npm ls --depth=0`、`node -v`
    - バックエンド：`backend/` で `./gradlew dependencies --configuration testRuntimeClasspath`、`java -version`
    - DB：`docker compose exec db psql -U taskboard_app -d taskboard -c 'select version()'`

  - Java：LTS 版（8・11・17・21・25）のうち最新の 25 を使う。無償の更新が最も長く続く（Eclipse Temurin で 2033年9月まで）。最新の 27 は LTS ではなく、サポートが半年で終わるため使わない
  - Spring Boot：LTS という区分がなく、新しいバージョンごとに無償サポートが約1年で終わる。そのため、サポート期限が最も遅い最新の 4.2 を使う（無償サポートは 2027年12月まで）。4.0 は 2026年12月末、3.5 は 2026年6月に無償サポートが終わる
  - Gradle と設定ファイルの形式（`application.yml`）：講義の手順やコマンドをそのまま使えるよう、講師の開発環境に合わせる。Gradle 9.3.1 は Spring Boot 4.2 が対応する Gradle 9 系で、Java 25 でも動く
- フロントエンドは、上の表以外のライブラリを使わない。APIの呼び出しは標準の `fetch`、ドラッグ&ドロップは HTML5 標準の機能、見た目は普通の CSS で作る。プロトタイプ（`prototype/`）の処理をそのまま持ち込めるようにするためである
- リスト・カード（lists / cards）の読み書きには JPA を使わず、Spring JDBC でSQLを自分で書く。SQLによる登録・取得・更新・削除を学ぶという目的（[要件定義書](../REQUIREMENTS.md)の「1.1 背景・目的」）に合わせるためである
- タスク（tasks）の読み取り API（[API設計](05_api-design.md)の A-06〜A-08）は、学習のため講座の構成に合わせて Spring Data JPA（Entity・Repository）を使う。テーブルは Flyway が作り、Hibernate は `ddl-auto: validate` で Entity とテーブルの形が合っているかを起動時に確かめるだけにする（Hibernate にもテーブルを作らせると、Flyway の履歴と実際のDBが食い違うため）
- 今回使わないもの：Next.js、Lombok、Redux などの状態管理ライブラリ、axios、UI部品のライブラリ

### 3.1 設定
| 項目 | 方法 |
|---|---|
| DBの接続情報 | `backend/.env` に書き、`application.yml` の `spring.config.import: optional:file:.env[.properties]` で読み込む。`.env` はGitに含めず、ひな形として `.env.example` を用意する |
| 開発用のDB | プロジェクトのルートの `docker-compose.yml` で PostgreSQL を Docker で動かす（配置は講座に合わせる）。ユーザー名・パスワードは `env_file` で `backend/.env` から読み込み、接続情報を1か所で管理する。パソコン側は `127.0.0.1` の 5432 番ポートで公開する（Homebrew 版などの PostgreSQL は止めておく） |
| 開発用のテストデータ | dev プロファイル（`application-dev.yml`）のときだけ、`spring.sql.init.mode: always` と `spring.sql.init.data-locations: classpath:db/dev/data.sql` で、起動のたびに tasks のテストデータを入れ直す。dev 以外では、Spring Boot の既定値（`mode: embedded`）により PostgreSQL に SQL ファイルは流れない。ファイルは既定の場所（`classpath:data.sql`）に置かず、誤って拾われないようにする |
| 起動の順番 | Flyway → data.sql（dev のみ）→ Hibernate（validate）。Spring Boot は Flyway と data.sql の順番を保証せず、`spring.jpa.defer-datasource-initialization` は Flyway と併用すると循環依存で起動できない。そこで dev のときだけ、`config/DevDataInitializationConfig` で「data.sql は Flyway の完了を待つ」依存関係を足す |
| 接続を受け付ける範囲 | `server.address=127.0.0.1` で、自分のパソコンからの接続だけを受け付ける |
| 開発中の転送 | `frontend/vite.config.ts` で、`/api` へのアクセスを `http://127.0.0.1:8080` に転送する（バックエンドは 127.0.0.1 だけで待ち受けるため、`localhost` とは書かない） |

## 4. ファイル構成
```
├── frontend/                            フロントエンド（React + Vite）
│   ├── src/
│   │   ├── main.tsx                     起動処理
│   │   ├── App.tsx                      ボード画面全体
│   │   ├── components/                  画面の部品（リスト、カード、入力画面）
│   │   ├── api.ts                       APIの呼び出し
│   │   ├── types.ts                     APIでやり取りするデータの型
│   │   └── App.css                      見た目
│   ├── index.html
│   ├── vite.config.ts                   Vite の設定（/api の転送など）
│   └── package.json                     使うライブラリの一覧
├── backend/                             バックエンド（Spring Boot）
│   ├── src/main/java/.../taskboard/
│   │   ├── controller/                  Controller（APIの受け付け）
│   │   ├── service/                     Service（処理の手順）
│   │   ├── repository/                  Repository（SQL・JPA）
│   │   ├── entity/                      Entity（JPA で読み書きするテーブルの形。tasks）
│   │   ├── config/                      設定クラス（dev のテストデータを Flyway の後に流す）
│   │   └── dto/                         リクエスト・レスポンスの形
│   ├── src/main/resources/
│   │   ├── application.yml              設定
│   │   ├── application-dev.yml          開発用の設定（dev プロファイル。テストデータの投入）
│   │   └── db/
│   │       ├── migration/               Flyway のSQL
│   │       │   ├── V1__create_tables.sql    テーブルの作成
│   │       │   ├── V2__insert_lists.sql     初期データ（リスト3件）
│   │       │   └── V3__create_tasks.sql     tasks テーブルの作成
│   │       └── dev/data.sql             開発用のテストデータ（tasks。dev のときだけ流す）
│   ├── src/test/java/                   テスト
│   ├── .env.example                     DB接続情報のひな形
│   ├── gradle/wrapper/                  Gradle Wrapper の設定（Gradle のバージョン）
│   ├── gradlew                          Gradle Wrapper
│   ├── settings.gradle                  プロジェクト名
│   └── build.gradle                     使うライブラリの一覧・ビルドの設定
├── prototype/                           画面イメージの認識合わせに使ったモック
├── docs/                                設計資料
│   ├── 01_functional-requirements.md    機能要件
│   ├── 02_non-functional-requirements.md 非機能要件
│   ├── 03_screen-design.md              画面設計
│   ├── 04_database-design.md            DB設計
│   ├── 05_api-design.md                 API設計
│   └── 06_architecture.md               システム構成・技術スタック（本書）
├── docker-compose.yml                   開発用の PostgreSQL（Docker）
├── .gitignore                           Gitに含めないファイルの一覧
├── README.md                            アプリの説明・実装状況・環境構築・起動方法（バックアップ手順は未対応）
└── REQUIREMENTS.md                      要件定義書
```

## 5. 起動の流れ（概要）
### 5.1 はじめの準備（1回だけ）
1. Java（LTS版）、Node.js（LTS版）、Docker Desktop をインストールする
2. `backend/.env.example` をコピーして `backend/.env` を作り、接続情報を書く
3. プロジェクトのルートで `docker compose up -d` を実行し、PostgreSQL を起動する。DBとDB接続用ユーザーは、初回の起動で自動で作られる
4. `frontend/` で `npm install` を実行し、ライブラリを入れる

テーブルの作成と初期データの登録は、Spring Boot の起動時に Flyway が自動で行う。

### 5.2 普段使うとき（完成版）
1. `frontend/` で `npm run build` を実行し、できたファイルを Spring Boot から配信できる場所に置く（置き方は実装のときに決め、README.md に書く）
2. `backend/` で `./gradlew bootRun` を実行し、サーバーを起動する
3. Chromeで `http://localhost:8080` を開く

### 5.3 開発中
1. `backend/` で `./gradlew bootRun --args='--spring.profiles.active=dev'` を実行する（dev プロファイル。tasks のテストデータが入る）
2. `frontend/` で `npm run dev` を実行する
3. Chromeで `http://localhost:5173` を開く

詳しい手順は、実装に合わせて README.md に書く。

## 6. データの流れ
APIの詳細は [API設計](05_api-design.md)、メッセージ（M-xx）は [画面設計](03_screen-design.md) を参照。

### 6.1 起動時（F-01）
> A-01（`GET /api/lists`）ができるまでの間は、代わりに `GET /api/tasks`（A-06）を呼び、フロントエンドで `status` ごとに分けて表示する。

```mermaid
sequenceDiagram
    actor U as 利用者
    participant FE as フロントエンド<br>（React）
    participant BE as バックエンド<br>（Spring Boot）
    participant DB as DB<br>（PostgreSQL）

    U->>FE: 画面を開く
    FE->>BE: GET /api/lists
    BE->>DB: SELECT（リストとカードを取得）
    DB-->>BE: リストとカードの一覧
    BE-->>FE: 200 リストとカード（JSON）
    FE-->>U: ボードを表示する
    alt 読み込みに失敗した場合
        FE-->>U: M-04 を表示する
    end
```

### 6.2 カードの追加・編集・削除・移動（F-02〜F-05）
カードの追加を例にする。編集・削除・移動も、呼び出すAPIが違うだけで流れは同じ。

```mermaid
sequenceDiagram
    actor U as 利用者
    participant FE as フロントエンド<br>（React）
    participant BE as バックエンド<br>（Spring Boot）
    participant DB as DB<br>（PostgreSQL）

    U->>FE: 入力して「保存」を押す
    FE->>FE: 入力チェック
    FE->>BE: POST /api/cards（入力内容）
    BE->>BE: 入力チェック
    BE->>DB: INSERT
    DB-->>BE: 登録したカード
    BE-->>FE: 201 登録したカード（JSON）
    FE->>BE: GET /api/lists
    BE-->>FE: 200 リストとカード（JSON）
    FE-->>U: 入力画面を閉じ、ボードに反映する
    alt 保存に失敗した場合
        BE-->>FE: エラー（400 / 500）
        FE-->>U: M-03 を表示し、入力画面のままにする
    end
```
- 画面は、DBへの保存に成功してから更新する。保存に失敗したのに画面だけ変わる、という食い違いを起こさないためである
- 保存に成功したら一覧を取り直して表示する。移動や削除のときに、ほかのカードの並び順（`position`）も変わるため、DBの状態をそのまま画面に映すほうが確実である

### 6.3 並べ替えボタン（F-07）
```mermaid
sequenceDiagram
    actor U as 利用者
    participant FE as フロントエンド<br>（React）
    participant BE as バックエンド<br>（Spring Boot）
    participant DB as DB<br>（PostgreSQL）

    U->>FE: リストの「優先度順」を押す
    FE->>FE: そのリストのカードを優先度順に並べた<br>カードIDの一覧を作る
    FE->>BE: PUT /api/lists/{id}/card-order（カードIDの一覧）
    BE->>BE: そのリストのカードと過不足がないか確かめる
    BE->>DB: UPDATE（各カードの position）<br>1つのトランザクションで行う
    BE-->>FE: 204
    FE->>BE: GET /api/lists
    BE-->>FE: 200 リストとカード（JSON）
    FE-->>U: 並べ替えた順で表示する
    alt 保存に失敗した場合
        FE-->>U: M-03 を表示し、元の並び順のままにする
    end
```
- 並べる順番はフロントエンドで決め、バックエンドはその順番を保存するだけにする。並べ方のルールを1か所（フロントエンド）にまとめるためである
