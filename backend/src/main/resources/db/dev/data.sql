-- =====================================================================
-- 開発用のテストデータ（tasks）
-- dev プロファイルで起動したときだけ、起動のたびに実行される（application-dev.yml）。
-- 毎回いったん空にしてから入れ直すので、dev で再起動するとこの状態に戻る。
-- lists / cards には触らない。
-- =====================================================================
TRUNCATE tasks RESTART IDENTITY;

INSERT INTO tasks (title, description, status, priority, due) VALUES
    ('企画書を作成する',           '来週の会議で使う資料',             'todo',        'high',   '2026-12-28'),
    ('議事録をまとめる',           '',                                 'todo',        'low',    NULL),
    ('参考書籍を探す',             '設計の参考になる本を2冊ほど',       'todo',        NULL,     NULL),
    ('API の設計を見直す',         'エラー時のレスポンスを決める',       'in_progress', 'high',   '2026-12-25'),
    ('テストデータを用意する',     'data.sql に 8 件ほど入れる',         'in_progress', 'medium', '2026-12-24'),
    ('開発環境を構築する',         'Spring Boot・PostgreSQL・Docker',   'done',        'medium', '2026-12-20'),
    ('要件定義書を書く',           '',                                 'done',        'high',   '2026-12-13'),
    ('リポジトリを作成する',       'GitHub に公開リポジトリを作る',      'done',        NULL,     NULL);
