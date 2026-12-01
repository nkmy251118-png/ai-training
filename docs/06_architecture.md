# システム構成・技術スタック

> [要件定義書](../REQUIREMENTS.md) の詳細資料です。システムの構成、使う技術、ファイル構成、各層の間のデータの流れをまとめます。

---

## 1. 構成図
```mermaid
flowchart LR
    subgraph PC["自分のパソコン"]
        direction LR
        FE["フロントエンド<br>ブラウザ（Google Chrome）<br>HTML / CSS / JavaScript"]
        BE["バックエンド<br>APIサーバー<br>Node.js + Express"]
        DB[("DB<br>PostgreSQL")]
        FE <-->|"HTTP（JSON）<br>http://localhost:3000"| BE
        BE <-->|"SQL<br>DB接続用ユーザーで接続"| DB
    end
```

## 2. 各層の役割
| 層 | 役割 |
|---|---|
| フロントエンド | 画面を表示する。利用者の操作を受け取り、APIを呼び出す。APIから受け取った結果で画面を更新する |
| バックエンド | フロントエンドのファイル（HTML / CSS / JavaScript）を配信する。APIとして依頼を受け付け、入力内容をチェックし、DBを読み書きする |
| DB | リストとカードのデータを保存する |

- フロントエンドのファイルもバックエンドから配信する。画面とAPIが同じアドレス（`http://localhost:3000`）になるため、ブラウザの制限（CORS）の設定は不要になる
- ブラウザから直接DBには接続しない。DBの接続情報（パスワードなど）をブラウザに渡さないためである

## 3. 技術スタック
| 層 | 技術 | 用途 |
|---|---|---|
| フロントエンド | HTML / CSS / JavaScript | 画面の構造・見た目・動作 |
| バックエンド | Node.js（LTS版） | サーバーでJavaScriptを動かす |
| バックエンド | Express | APIとファイル配信 |
| バックエンド | pg | Node.jsからPostgreSQLに接続する |
| バックエンド | dotenv | `.env` から接続情報を読み込む |
| DB | PostgreSQL | データの保存 |

- フロントエンドはライブラリやフレームワークを使わない（第1版と同じ）
- バックエンドは、フロントエンドと同じ JavaScript で書ける Node.js を使う。学ぶ言語を増やさず、3層構造の理解に集中するためである
- バックエンドのライブラリは上の3つに限る

## 4. ファイル構成
```
├── public/                              フロントエンド
│   ├── index.html                       画面の構造
│   ├── style.css                        見た目
│   └── script.js                        動作・APIの呼び出し
├── server.js                            バックエンド（API）
├── db/
│   ├── schema.sql                       テーブルの作成
│   └── seed.sql                         初期データ（リスト3件）
├── docs/                                設計資料
│   ├── 01_functional-requirements.md    機能要件
│   ├── 02_non-functional-requirements.md 非機能要件
│   ├── 03_screen-design.md              画面設計
│   ├── 04_database-design.md            DB設計
│   ├── 05_api-design.md                 API設計
│   └── 06_architecture.md               システム構成・技術スタック（本書）
├── .env.example                         DB接続情報のひな形
├── .gitignore                           Gitに含めないファイルの一覧
├── package.json                         使うライブラリの一覧
├── README.md                            アプリの説明・起動方法・バックアップ手順
└── REQUIREMENTS.md                      要件定義書
```

## 5. 起動の流れ（概要）
1. PostgreSQL を起動する
2. DBとDB接続用ユーザーを作り、`db/schema.sql` と `db/seed.sql` を実行する
3. `.env.example` をコピーして `.env` を作り、接続情報を書く
4. `npm install` でライブラリを入れる
5. `npm start` でサーバーを起動する
6. Chromeで `http://localhost:3000` を開く

詳しい手順は、実装に合わせて README.md に書く。

## 6. データの流れ
APIの詳細は [API設計](05_api-design.md)、メッセージ（M-xx）は [画面設計](03_screen-design.md) を参照。

### 6.1 起動時（F-01）
```mermaid
sequenceDiagram
    actor U as 利用者
    participant FE as フロントエンド<br>（ブラウザ）
    participant BE as バックエンド<br>（APIサーバー）
    participant DB as DB<br>（PostgreSQL）

    U->>FE: 画面を開く
    FE->>BE: GET /api/lists
    BE->>DB: SELECT（リストとカードを結合して取得）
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
    participant FE as フロントエンド<br>（ブラウザ）
    participant BE as バックエンド<br>（APIサーバー）
    participant DB as DB<br>（PostgreSQL）

    U->>FE: 入力して「保存」を押す
    FE->>FE: 入力チェック
    FE->>BE: POST /api/cards（入力内容）
    BE->>BE: 入力チェック
    BE->>DB: INSERT
    DB-->>BE: 登録したカード
    BE-->>FE: 201 登録したカード（JSON）
    FE-->>U: 入力画面を閉じ、ボードに反映する
    alt 保存に失敗した場合
        BE-->>FE: エラー（400 / 500）
        FE-->>U: M-03 を表示し、入力画面のままにする
    end
```
- 画面は、DBへの保存に成功してから更新する。保存に失敗したのに画面だけ変わる、という食い違いを起こさないためである
