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
- 新しく追加・移動したカードの `position` は、移動先リストの中で一番大きい値＋1 とする（＝一番下に置く）

## 3. 初期データ
`lists` テーブルに次の3件を登録しておく。

| id | name | position |
|---|---|---|
| 1 | 未着手 | 1 |
| 2 | 進行中 | 2 |
| 3 | 完了 | 3 |
