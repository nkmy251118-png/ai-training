-- =====================================================================
-- テーブルの作成（docs/04_database-design.md の「2. テーブル定義」）
-- Flyway が起動時に1回だけ実行する。適用済みのファイルは書き換えないこと
-- （変更が必要なときは V3__... のように新しいファイルを追加する）
-- =====================================================================

-- リスト（未着手・進行中・完了）
CREATE TABLE lists (
    id       integer     GENERATED ALWAYS AS IDENTITY PRIMARY KEY, -- リストID（自動で連番）
    name     varchar(20) NOT NULL,                                 -- リスト名
    position integer     NOT NULL UNIQUE                           -- 表示順（小さいものから左）
);

-- カード（1件のタスク）
CREATE TABLE cards (
    id          integer      GENERATED ALWAYS AS IDENTITY PRIMARY KEY, -- カードID（自動で連番）
    -- 所属するリスト。カードが入っているリストは削除できない（削除制限）
    list_id     integer      NOT NULL REFERENCES lists (id) ON DELETE RESTRICT,
    -- タイトル。空文字・空白だけは不可
    title       varchar(100) NOT NULL CHECK (btrim(title) <> ''),
    -- 説明文。1000文字まで
    description text         NOT NULL DEFAULT '' CHECK (char_length(description) <= 1000),
    -- 優先度。NULL は「なし」
    priority    varchar(10)  CHECK (priority IN ('high', 'medium', 'low')),
    due         date,                                               -- 期限
    position    integer      NOT NULL,                              -- リスト内の並び順（1から連番）
    created_at  timestamptz  NOT NULL DEFAULT now(),                -- 作成日時
    updated_at  timestamptz  NOT NULL DEFAULT now()                 -- 更新日時（更新のたびにアプリで変える）
);

-- リストごとにカードを並び順で取り出すときに使う索引
-- (list_id, position) は振り直しの途中で一時的に重なるため、重複不可にはしない
CREATE INDEX cards_list_id_position_idx ON cards (list_id, position);
