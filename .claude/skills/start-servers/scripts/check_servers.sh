#!/bin/bash
# タスクボードの開発サーバーが、決まったポートで正しく動いているかを調べる。
# 使い方: check_servers.sh              今の状態を1回だけ調べる
#         check_servers.sh --wait 60    両方が正常になるまで、最大60秒待つ
# 終了コード: 0 = 両方正常 / 1 = 正常でないものがある / 2 = 使い方の誤り
set -u

limit=0
if [ $# -gt 0 ]; then
  if [ "$1" != "--wait" ] || ! [[ "${2:-}" =~ ^[0-9]+$ ]]; then
    echo "使い方: check_servers.sh [--wait 秒数]" >&2
    exit 2
  fi
  limit=$2
fi

in_use() { [ -n "$(lsof -nP -t -iTCP:"$1" -sTCP:LISTEN 2>/dev/null)" ]; }

# 別のアプリが同じポートで応答することもあるため、中身がタスクボードのものかまで見る
backend_ok() {
  curl -sf -m 3 http://127.0.0.1:8080/api/tasks 2>/dev/null |
    python3 -c 'import json, sys
tasks = json.load(sys.stdin)
sys.exit(not (isinstance(tasks, list) and all("status" in t for t in tasks)))' 2>/dev/null
}
frontend_ok() {
  curl -sf -m 3 http://localhost:5173/ 2>/dev/null | grep -q '<title>タスクボード</title>'
}

report() { # 名前 ポート 正常か(0/1)
  if [ "$3" -eq 0 ]; then
    echo "${1}（${2} 番）: 正常"
  elif in_use "$2"; then
    echo "${1}（${2} 番）: ポートは使われているが、タスクボードとして正しく応答しない"
  else
    echo "${1}（${2} 番）: 起動していない"
  fi
}

SECONDS=0
while :; do
  backend_ok; backend=$?
  frontend_ok; frontend=$?
  [ $backend -eq 0 ] && [ $frontend -eq 0 ] && break
  [ $SECONDS -ge "$limit" ] && break
  sleep 1
done

report "バックエンド" 8080 $backend
report "フロントエンド" 5173 $frontend
[ $backend -eq 0 ] && [ $frontend -eq 0 ]
