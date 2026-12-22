#!/usr/bin/env python3
"""Claude Code の PreToolUse フック（Bash）: Git の運用ルールを守らせる。

止めるもの（終了コード 2 で、理由を Claude に返す）
  1. main ブランチの上での git commit / git push
  2. main への push（git push origin main、HEAD:main、--all、--mirror など）
  3. 命名ルールに合わないブランチの作成
     （git checkout -b / git switch -c / git branch / git worktree add -b など）
     ルール: <種類>/<イシュー番号>-<説明>  例: feature/12-card-api
     種類: feature / fix / docs / chore、説明: 英小文字・数字・ハイフン

すり抜け対策
  - bash -c / sh -c / zsh -c に渡したコマンドの中身も調べる
  - cd / pushd で移動した先、git -C で指定した場所のブランチを調べる
  - ヒアドキュメント（<<'EOF' 〜 EOF）の本文はコマンドとして扱わない
    （コミットメッセージに書いた文章を誤って止めないため）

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
SHELLS = {"bash", "sh", "zsh"}
# コマンドの前に付けて使う、別のコマンドを起動するだけのもの（読み飛ばす）
WRAPPERS = {"env", "command", "exec", "time", "nohup", "sudo"}
SEPARATORS = {"&&", "||", ";", "|", "&", "(", ")", "|&", ";;"}
MAX_DEPTH = 5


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


def strip_heredocs(command: str) -> str:
    """<<EOF / <<'EOF' / <<-EOF の本文（区切りの行まで）を取り除く。"""
    lines = command.split("\n")
    result, i = [], 0
    while i < len(lines):
        line = lines[i]
        result.append(line)
        delimiters = re.findall(r"<<-?\s*(['\"]?)([A-Za-z_][A-Za-z0-9_]*)\1", line)
        i += 1
        for _, delim in delimiters:
            while i < len(lines) and lines[i].strip() != delim:
                i += 1
            i += 1  # 区切りの行も飛ばす
    return "\n".join(result)


def tokenize(command: str):
    """クォートを保ったまま単語と区切り記号（&& ; | など）に分ける。"""
    try:
        lexer = shlex.shlex(command.replace("\n", " ; "), posix=True, punctuation_chars=";&|()<>")
        lexer.whitespace_split = True
        return list(lexer)
    except ValueError:
        return command.replace("\n", " ; ").split()


def split_commands(tokens):
    """区切り記号でコマンドごとに分け、リダイレクト（> file、2>&1 など）を取り除く。"""
    commands, current, skip_next = [], [], False
    for tok in tokens:
        if skip_next:
            skip_next = False
            continue
        if tok in SEPARATORS:
            if current:
                commands.append(current)
            current = []
            continue
        if re.fullmatch(r"[<>&]+", tok):
            # リダイレクト記号（>、>>、2>&1、<<EOF など）と、その次の1語（ファイル名・番号・区切り語）を飛ばす
            if current and current[-1].isdigit():
                current.pop()  # 2>&1 の「2」
            skip_next = True
            continue
        current.append(tok)
    if current:
        commands.append(current)
    return commands


def resolve(cwd: str, path: str) -> str:
    return os.path.normpath(os.path.join(cwd, os.path.expanduser(path)))


def check_branch_name(name: str) -> None:
    if name and not BRANCH_RULE.match(name):
        block(f"ブランチ名「{name}」はルールに合いません。<種類>/<イシュー番号>-<説明>"
              f"（例: feature/12-card-api、種類は feature / fix / docs / chore）にしてください")


def check_git(args, cwd: str) -> None:
    # git -C <dir> / -c <k=v> などのグローバルオプション
    while args and args[0].startswith("-"):
        opt = args.pop(0)
        if opt == "-C" and args:
            cwd = resolve(cwd, args.pop(0))
        elif opt in ("-c", "--git-dir", "--work-tree", "--namespace") and args:
            args.pop(0)
    if not args:
        return
    sub, args = args[0], args[1:]

    if sub in ("commit", "push"):
        branch = current_branch(cwd)
        if branch in PROTECTED:
            block(f"{branch} ブランチの上で git {sub} はできません。イシューを作り、作業用ブランチを切ってください")
    if sub == "push":
        if {"--all", "--mirror"} & set(args):
            block("git push --all / --mirror は main も送ってしまうため禁止です。ブランチを指定して push してください")
        for a in args:
            if a.startswith("-"):
                continue
            target = a.split(":")[-1].lstrip("+")
            if target.startswith("refs/heads/"):
                target = target[len("refs/heads/"):]
            if target in PROTECTED:
                block("main への直接 push は禁止です。PR を作ってマージしてください")

    if sub in ("checkout", "switch"):
        for i, a in enumerate(args):
            if a in ("-b", "-B", "-c", "-C", "--create", "--force-create", "--orphan") and i + 1 < len(args):
                check_branch_name(args[i + 1])
                break
    elif sub == "worktree" and args and args[0] == "add":
        rest = args[1:]
        for i, a in enumerate(rest):
            if a in ("-b", "-B", "--orphan") and i + 1 < len(rest):
                check_branch_name(rest[i + 1])
                break
    elif sub == "branch":
        # 一覧表示・削除・追跡設定以外で、オプションでない引数が新しいブランチ名
        flags = {a for a in args if a.startswith("-")}
        names = [a for a in args if not a.startswith("-")]
        if names and not flags & {"-d", "-D", "--delete", "-l", "--list", "-a", "--all", "-r",
                                  "--remotes", "--show-current", "--contains", "--no-contains",
                                  "--merged", "--no-merged", "--points-at", "-u",
                                  "--set-upstream-to", "--unset-upstream", "--edit-description"}:
            renaming = flags & {"-m", "-M", "--move", "-c", "-C", "--copy"}
            check_branch_name(names[-1] if renaming else names[0])


def check_command(command: str, cwd: str, depth: int = 0) -> None:
    if depth > MAX_DEPTH:
        return
    for words in split_commands(tokenize(strip_heredocs(command))):
        # 先頭の環境変数代入（FOO=bar git ...）や env / sudo などを読み飛ばす
        while words and (re.match(r"^[A-Za-z_][A-Za-z0-9_]*=", words[0])
                         or os.path.basename(words[0]) in WRAPPERS):
            words.pop(0)
        if not words:
            continue
        name = os.path.basename(words[0])

        if name in ("cd", "pushd"):
            target = next((w for w in words[1:] if not w.startswith("-")), "~")
            cwd = resolve(cwd, target)
        elif name in SHELLS:
            # bash -c "..." / bash -lc "..." の中身を同じように調べる
            for i, w in enumerate(words[1:], start=1):
                if re.fullmatch(r"-[A-Za-z]*c[A-Za-z]*", w) and i + 1 < len(words):
                    check_command(words[i + 1], cwd, depth + 1)
                    break
        elif name == "git":
            check_git(words[1:], cwd)


def main() -> None:
    try:
        payload = json.load(sys.stdin)
    except Exception:
        return
    command = (payload.get("tool_input") or {}).get("command") or ""
    if "git" not in command:
        return
    cwd = payload.get("cwd") or os.environ.get("CLAUDE_PROJECT_DIR") or os.getcwd()
    check_command(command, cwd)


if __name__ == "__main__":
    main()
