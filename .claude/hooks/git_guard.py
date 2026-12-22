#!/usr/bin/env python3
"""Claude Code の PreToolUse フック（Bash）: Git の運用ルールを守らせる。

止めるもの（終了コード 2 で、理由を Claude に返す）
  1. main ブランチの上での git commit / git push
  2. main への push（git push origin main、HEAD:main など）
  3. 命名ルールに合わないブランチの作成
     ルール: <種類>/<イシュー番号>-<説明>  例: feature/12-card-api
     種類: feature / fix / docs / chore、説明: 英小文字・数字・ハイフン
ルールの説明は CLAUDE.md の「Git の運用ルール」を参照。
"""
import json
import os
import re
import shlex
import subprocess
import sys

BRANCH_RULE = re.compile(r"^(feature|fix|docs|chore)/[0-9]+-[a-z0-9]+(-[a-z0-9]+)*$")
PROTECTED = {"main"}


def block(reason: str) -> None:
    print(f"[git-guard] {reason}（CLAUDE.md の「Git の運用ルール」を参照）", file=sys.stderr)
    sys.exit(2)


def current_branch(cwd: str) -> str:
    try:
        out = subprocess.run(
            ["git", "-C", cwd, "branch", "--show-current"],
            capture_output=True, text=True, timeout=5,
        )
        return out.stdout.strip()
    except Exception:
        return ""


def git_commands(command: str):
    """コマンド文字列を && ; || | で区切り、git で始まるものを [サブコマンド, 引数...] で返す。"""
    for part in re.split(r"&&|\|\||;|\||\n", command):
        try:
            words = shlex.split(part)
        except ValueError:
            words = part.split()
        # 先頭の環境変数代入（FOO=bar git ...）を読み飛ばす
        while words and re.match(r"^[A-Za-z_][A-Za-z0-9_]*=", words[0]):
            words.pop(0)
        if not words or os.path.basename(words[0]) != "git":
            continue
        args = words[1:]
        # git -C <dir> / -c <k=v> などのグローバルオプションを読み飛ばす
        while args and args[0].startswith("-"):
            opt = args.pop(0)
            if opt in ("-C", "-c", "--git-dir", "--work-tree") and args:
                args.pop(0)
        if args:
            yield args[0], args[1:]


def main() -> None:
    try:
        payload = json.load(sys.stdin)
    except Exception:
        return
    command = (payload.get("tool_input") or {}).get("command") or ""
    if "git" not in command:
        return
    cwd = payload.get("cwd") or os.environ.get("CLAUDE_PROJECT_DIR") or os.getcwd()

    for sub, args in git_commands(command):
        if sub in ("commit", "push"):
            branch = current_branch(cwd)
            if branch in PROTECTED:
                block(f"{branch} ブランチの上で git {sub} はできません。イシューを作り、作業用ブランチを切ってください")
        if sub == "push":
            for a in args:
                target = a.split(":")[-1].removeprefix("refs/heads/").lstrip("+")
                if target in PROTECTED and not a.startswith("-"):
                    block("main への直接 push は禁止です。PR を作ってマージしてください")

        new_branch = None
        if sub in ("checkout", "switch"):
            for i, a in enumerate(args):
                if a in ("-b", "-B", "-c", "-C", "--create", "--force-create") and i + 1 < len(args):
                    new_branch = args[i + 1]
                    break
        elif sub == "branch":
            # 一覧表示・削除・名前変更以外で、オプションでない最初の引数が新しいブランチ名
            flags = [a for a in args if a.startswith("-")]
            names = [a for a in args if not a.startswith("-")]
            if names and not set(flags) & {"-d", "-D", "--delete", "-l", "--list", "-a", "-r",
                                          "--show-current", "--contains", "--merged", "--no-merged",
                                          "-u", "--set-upstream-to", "--unset-upstream"}:
                new_branch = names[-1] if set(flags) & {"-m", "-M", "--move"} else names[0]
        if new_branch and not BRANCH_RULE.match(new_branch):
            block(f"ブランチ名「{new_branch}」はルールに合いません。<種類>/<イシュー番号>-<説明>"
                  f"（例: feature/12-card-api、種類は feature / fix / docs / chore）にしてください")


if __name__ == "__main__":
    main()
