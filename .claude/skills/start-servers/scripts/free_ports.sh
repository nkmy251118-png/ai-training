#!/bin/bash
# 開発サーバーのポートを使っているプロセスを止めて、ポートを空ける。
# 使い方: free_ports.sh [8080] [5173]   （省略すると両方）
# 終了コード: 0 = 空いた / 1 = 空けられなかった / 2 = 対象外のポート
set -u

[ $# -eq 0 ] && set -- 8080 5173

for port in "$@"; do
  case "$port" in
    8080 | 5173) ;;
    *) echo "対象外のポートです: ${port}（8080 と 5173 だけを扱います）" >&2; exit 2 ;;
  esac
done

# 指定のポートで待ち受けているプロセスの番号
# （接続しているだけのブラウザなどを止めないよう、LISTEN だけに絞る）
listeners() { lsof -nP -t -iTCP:"$1" -sTCP:LISTEN 2>/dev/null | sort -u; }

# ポートが空くまで、最大 $2 秒待つ
wait_free() {
  local i
  for ((i = 0; i < $2 * 5; i++)); do
    [ -z "$(listeners "$1")" ] && return 0
    sleep 0.2
  done
  return 1
}

free_port() {
  local port=$1 pid name containers
  if [ -z "$(listeners "$port")" ]; then
    echo "$port 番: 空いています"
    return 0
  fi

  # Docker のコンテナが使っているときは、そのコンテナだけを止める
  # （Docker 本体のプロセスを止めると、DB などほかのコンテナも止まってしまうため）
  containers=$(docker ps -q --filter "publish=$port" 2>/dev/null)
  if [ -n "$containers" ]; then
    echo "$port 番: コンテナを停止します: $(docker ps --filter "publish=$port" --format '{{.Names}}' | tr '\n' ' ')"
    # shellcheck disable=SC2086
    docker stop $containers >/dev/null
    wait_free "$port" 5 && { echo "$port 番: 空きました"; return 0; }
  fi

  for pid in $(listeners "$port"); do
    name=$(ps -o command= -p "$pid" | cut -c1-120)
    case "$name" in
      *com.docker* | *Docker.app*)
        echo "$port 番: Docker 本体が使っています。Docker は止めません（PID ${pid}）" >&2
        return 1 ;;
    esac
    echo "$port 番: プロセスを停止します: PID $pid  $name"
    kill "$pid"
  done
  wait_free "$port" 8 && { echo "$port 番: 空きました"; return 0; }

  # 普通の終了で止まらないときだけ、強制終了する
  for pid in $(listeners "$port"); do
    echo "$port 番: 止まらないため強制終了します: PID $pid"
    kill -9 "$pid"
  done
  wait_free "$port" 3 && { echo "$port 番: 空きました"; return 0; }

  echo "$port 番: 空けられませんでした。使っているもの:" >&2
  lsof -nP -iTCP:"$port" -sTCP:LISTEN >&2
  return 1
}

status=0
for port in "$@"; do
  free_port "$port" || status=1
done
exit $status
