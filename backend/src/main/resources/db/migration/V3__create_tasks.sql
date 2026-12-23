-- =====================================================================
-- タスクのテーブルを作成（docs/04_database-design.md の「2.4 tasks」）
-- 講座の構成に合わせ、進み具合を status 列で表す。既存の lists / cards はそのまま残す
-- Flyway が起動時に1回だけ実行する。適用済みのファイルは書き換えないこと
-- =====================================================================
CREATE TABLE tasks (
    id          integer      GENERATED ALWAYS AS IDENTITY PRIMARY KEY, -- タスクID（自動で連番）
    -- タイトル。空文字・空白だけは不可
    title       varchar(100) NOT NULL CHECK (btrim(title) <> ''),
    -- 説明文。1000文字まで
    description text         NOT NULL DEFAULT '' CHECK (char_length(description) <= 1000),
    -- 進み具合。todo（未着手）/ in_progress（進行中）/ done（完了）
    status      varchar(20)  NOT NULL CHECK (status IN ('todo', 'in_progress', 'done')),
    -- 優先度。NULL は「なし」
    priority    varchar(10)  CHECK (priority IN ('high', 'medium', 'low')),
    due         date,                                               -- 期限
    created_at  timestamptz  NOT NULL DEFAULT now(),                -- 作成日時
    updated_at  timestamptz  NOT NULL DEFAULT now()                 -- 更新日時（更新のたびにアプリで変える）
);

-- ステータス別に取り出すときに使う索引
CREATE INDEX tasks_status_idx ON tasks (status);
