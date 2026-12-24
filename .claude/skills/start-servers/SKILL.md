---
name: start-servers
description: タスクボードの開発サーバー（バックエンド 8080、フロントエンド 5173）を起動・再起動する手順。「サーバーを起動して」「動作確認したい」「画面を開きたい」と言われたとき、ポートの競合（Port already in use など）が起きたとき、bootRun や npm run dev を実行する前に必ず使う。
---

# 開発サーバーの起動

サーバーは必ず次のポートで動かす。別のポートでは起動しない（画面から API への転送先が決まっているため、一時的にでも変えると正しく動かない）。

| サーバー | ポート |
|---|---|
| バックエンド（Spring Boot） | 8080 |
| フロントエンド（Vite） | 5173 |

ポートが使われていたら、使っているものを止めてから起動する。この停止はユーザーが許可済みなので、毎回の確認はいらない。

## 手順
コマンドはプロジェクトのルートで実行する。

1. DB を起動する
   ```
   docker compose up -d
   ```
2. ポートを空ける（片方だけ起動するときは `8080` か `5173` だけを渡す）
   ```
   bash .claude/skills/start-servers/scripts/free_ports.sh 8080 5173
   ```
   止めたものが表示されるので、あとでユーザーに伝える。終了コードが 0 でないときは、別のポートに逃げず、表示された理由をユーザーに伝えて止まる。
3. サーバーを、それぞれ別の Bash 呼び出しでバックグラウンド（`run_in_background: true`）で起動する。2 と同じコマンドにつなげない（フックは実行前のポートを調べるため、止められる）
   ```
   cd backend && ./gradlew bootRun --args='--spring.profiles.active=dev'
   ```
   ```
   cd frontend && npm run dev
   ```
   - `frontend/node_modules` がなければ、先に `npm install` を実行する
   - dev プロファイルで起動すると、`tasks` テーブルはテストデータ8件に戻る。データを残したいと言われているときは `--args=...` を付けない
4. 動いていることを確かめる。両方 200 になるまで待つ（目安は30秒以内）
   ```
   curl -s -o /dev/null -w '%{http_code}\n' http://localhost:5173/
   curl -s -o /dev/null -w '%{http_code}\n' http://localhost:5173/api/tasks
   ```
5. ユーザーに、開く URL（`http://localhost:5173`）と、ポートを空けるために止めたものを伝える

## してはいけないこと
- `--port`、`--server.port`、`SERVER_PORT` などで別のポートを指定する
- `vite.config.ts` の `strictPort: true` を外す、設定ファイルのポート番号を変える
- 8080 / 5173 以外のポートを使っているプロセスを止める
