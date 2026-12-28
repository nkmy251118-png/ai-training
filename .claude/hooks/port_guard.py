#!/usr/bin/env python3
"""Claude Code の PreToolUse フック（Bash）: 開発サーバーを決まったポートで起動させる。

止めるもの（終了コード 2 で、理由を Claude に返す）
  1. 8080 以外のポートを指定したバックエンドの起動
     （--server.port=9090、-Dserver.port=9090、SERVER_PORT=9090 など）
  2. 5173 以外のポートを指定したフロントエンドの起動（--port 3000）と、strictPort を外す指定
  3. 指定のポートが使われたままでの起動（先に free_ports.sh で空けさせる）

ルールの説明は CLAUDE.md の「開発サーバーのポート」を参照。
コマンドの分け方は git_guard.py と同じものを使う。
"""
import json
import os
import re
import subprocess
import sys

sys.dont_write_bytecode = True  # git_guard の読み込みで __pycache__ を作らない
from git_guard import MAX_DEPTH, SHELLS, WRAPPERS, split_commands, strip_heredocs, tokenize

BACKEND_PORT = 8080
FRONTEND_PORT = 5173
FREE_PORTS = "bash .claude/skills/start-servers/scripts/free_ports.sh"
ASSIGNMENT = re.compile(r"^[A-Za-z_][A-Za-z0-9_]*=")
# server.port=9090 / SERVER_PORT=9090 / "server.port":9090
SERVER_PORT = re.compile(r"server[._]port[\"']?\s*[=:]\s*[\"']?(\w+)", re.IGNORECASE)


def block(reason: str) -> None:
    print(f"[port-guard] {reason}（CLAUDE.md の「開発サーバーのポート」を参照）", file=sys.stderr)
    sys.exit(2)


def in_use(port: int) -> bool:
    try:
        out = subprocess.run(["lsof", "-nP", "-t", f"-iTCP:{port}", "-sTCP:LISTEN"],
                             capture_output=True, text=True, timeout=5)
        return bool(out.stdout.strip())
    except Exception:
        return False


def require_free(port: int) -> None:
    if in_use(port):
        block(f"{port} 番ポートが使われています。別のポートにせず、先に `{FREE_PORTS} {port}` を"
              "単独で実行して空けてから、もう一度起動してください")


def server_kind(words):
    """サーバーを起動するコマンドなら "backend" / "frontend" を返す。"""
    name = os.path.basename(words[0])
    args = words[1:]
    if name in ("gradlew", "gradle"):
        return "backend" if any(a.split(":")[-1] in ("bootRun", "bootTestRun") for a in args) else None
    if name == "java":
        return "backend" if any("taskboard" in a for a in args) else None
    if name in ("npm", "pnpm", "yarn"):
        if "vite" not in args:
            return "frontend" if "dev" in args else None
        args = args[args.index("vite") + 1:]
    elif name in ("npx", "node") and any(os.path.basename(a) in ("vite", "vite.js") for a in args):
        i = next(i for i, a in enumerate(args) if os.path.basename(a) in ("vite", "vite.js"))
        args = args[i + 1:]
    elif name != "vite":
        return None
    # vite build などはサーバーの起動ではない
    if {"build", "optimize", "preview", "--version", "-v", "--help", "-h"} & set(args):
        return None
    return "frontend"


def check_backend(text: str) -> None:
    for value in SERVER_PORT.findall(text):
        if value != str(BACKEND_PORT):
            block(f"バックエンドは必ず {BACKEND_PORT} 番で起動します（{value} は使えません）")
    require_free(BACKEND_PORT)


def check_frontend(words) -> None:
    for i, w in enumerate(words):
        following = words[i + 1] if i + 1 < len(words) else ""
        value = following if w == "--port" else w[len("--port="):] if w.startswith("--port=") else None
        if value is not None and value != str(FRONTEND_PORT):
            block(f"フロントエンドは必ず {FRONTEND_PORT} 番で起動します（{value} は使えません）")
        if w in ("--no-strictPort", "--strictPort=false") or (w == "--strictPort" and following == "false"):
            block("strictPort を外すと別のポートで起動してしまうため禁止です")
    require_free(FRONTEND_PORT)


def check_command(command: str, env: str = "", depth: int = 0) -> None:
    if depth > MAX_DEPTH:
        return
    for words in split_commands(tokenize(strip_heredocs(command))):
        # 「FOO=bar コマンド」はそのコマンドだけ、「export FOO=bar」は以降のコマンドにも効く
        local_env = ""
        while words and (ASSIGNMENT.match(words[0]) or os.path.basename(words[0]) in WRAPPERS):
            local_env += " " + words.pop(0)
        if not words:
            continue
        name = os.path.basename(words[0])
        if name == "export":
            env += " " + " ".join(words[1:])
        elif name in SHELLS:
            for i, w in enumerate(words[1:], start=1):
                if re.fullmatch(r"-[A-Za-z]*c[A-Za-z]*", w) and i + 1 < len(words):
                    check_command(words[i + 1], env + local_env, depth + 1)
                    break
                if not w.startswith("-"):
                    # sh gradlew bootRun のように、スクリプトを直接渡したとき
                    if server_kind(words[i:]) == "backend":
                        check_backend(" ".join([env, local_env, *words]))
                    break
        else:
            kind = server_kind(words)
            if kind == "backend":
                check_backend(" ".join([env, local_env, *words]))
            elif kind == "frontend":
                check_frontend(words)


def main() -> None:
    try:
        payload = json.load(sys.stdin)
    except Exception:
        return
    command = (payload.get("tool_input") or {}).get("command") or ""
    check_command(command)


if __name__ == "__main__":
    main()
