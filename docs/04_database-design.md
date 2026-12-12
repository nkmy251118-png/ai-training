# DB設計

> [要件定義書](../REQUIREMENTS.md) の詳細資料です。DB（PostgreSQL）のテーブルの構成と、各テーブルの項目をまとめます。

---

## 1. ER図
```mermaid
erDiagram
    lists ||--o{ cards : "1つのリストに複数のカードが入る"
    lists {
        integer id PK "リストID"
        varchar name "リスト名"
        integer position "表示順（左から）"
    }
    cards {
        integer id PK "カードID"
        integer list_id FK "所属するリストのID"
        varchar title "タイトル"
        text description "説明文"
        varchar priority "優先度"
        date due "期限"
        integer position "リスト内の並び順（上から）"
        timestamptz created_at "作成日時"
        timestamptz updated_at "更新日時"
    }
```
- リストは画面から追加・削除しないが、テーブルを分けておく。今後リストの追加・削除・名前変更（[要件定義書](../REQUIREMENTS.md)の「今後の追加候補」）を作るときに、DBの形を変えずに済むようにするためである

## 2. テーブル定義

### 2.1 lists（リスト）
| 列名 | 型 | 必須 | 制約・初期値 | 内容 |
|---|---|---|---|---|
| id | integer | ○ | 主キー。自動で連番を付ける | リストID |
| name | varchar(20) | ○ | | リスト名 |
| position | integer | ○ | 重複不可 | 表示順。小さいものから左に並べる |

### 2.2 cards（カード）
| 列名 | 型 | 必須 | 制約・初期値 | 内容 |
|---|---|---|---|---|
| id | integer | ○ | 主キー。自動で連番を付ける | カードID |
| list_id | integer | ○ | 外部キー（`lists.id`） | 所属するリスト |
| title | varchar(100) | ○ | 空文字不可 | タイトル |
| description | text | ○ | 初期値は空文字。1000文字まで | 説明文 |
| priority | varchar(10) | － | `high` / `medium` / `low` / NULL のいずれか | 優先度。NULLは「なし」 |
| due | date | － | | 期限 |
| position | integer | ○ | | リスト内の並び順。小さいものから上に並べる |
| created_at | timestamptz | ○ | 初期値は登録した日時 | 作成日時 |
| updated_at | timestamptz | ○ | 初期値は登録した日時。更新のたびに変える | 更新日時 |

- カードが入っているリストは削除できないようにする（外部キーの削除制限）

### 2.3 カードの並び順（`cards.position`）の決まり
| 操作 | `position` の付け方 |
|---|---|
| 追加 | そのリストの中で一番大きい値＋1 とする（＝一番下に置く） |
| 移動・並び替え（A-03） | 指定した位置に差し込み、移動元と移動先のリストの `position` を 1 から振り直す |
| 削除（A-04） | そのリストの `position` を 1 から振り直す |
| 並べ替えボタン（A-05） | 指定した順に `position` を 1 から付け直す |

- これにより、各リストの `position` は常に 1, 2, 3 … の連番になる
- 振り直しは、1つの操作の中の複数の UPDATE を1つのトランザクションにまとめて行う。途中で失敗したときに、並び順が中途半端な状態で残らないようにするためである
- `(list_id, position)` に重複不可の制約は付けない。振り直しの途中で一時的に値が重なるためである

## 3. 初期データ
`lists` テーブルに次の3件を登録しておく。登録は Flyway のSQLファイル（`V2__insert_lists.sql`）で行う。テーブルの作成も同じく Flyway のSQLファイル（`V1__create_tables.sql`）で行う（[システム構成](06_architecture.md)の「ファイル構成」）。

| id | name | position |
|---|---|---|
| 1 | 未着手 | 1 |
| 2 | 進行中 | 2 |
| 3 | 完了 | 3 |
