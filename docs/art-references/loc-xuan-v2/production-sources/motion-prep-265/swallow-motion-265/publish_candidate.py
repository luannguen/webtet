"""Publish only the exact verified PREP-07 candidate files from a detached worktree."""
import argparse, json, subprocess, tempfile, sys
from pathlib import Path
from import_candidate import import_pack


def git(repo, *args):
    p = subprocess.run(['git', '-C', str(repo), *args], check=True, text=True, stdout=subprocess.PIPE)
    return p.stdout.strip()


def publish(repo, zip_path):
    repo = Path(git(repo, 'rev-parse', '--show-toplevel')).resolve()
    zip_path = zip_path.resolve(strict=True)
    git(repo, 'fetch', 'origin', 'main')
    head = git(repo, 'rev-parse', 'origin/main')
    temp = Path(tempfile.mkdtemp(prefix='lx265-source-'))
    work = temp / 'checkout'
    git(repo, 'worktree', 'add', '--detach', str(work), head)
    try:
        data = import_pack(zip_path, work, apply=True)
        paths = data['new_files']
        if paths:
            git(work, 'add', '--', *paths)
            staged = set(git(work, 'diff', '--cached', '--name-only').splitlines())
            if staged != set(paths):
                raise RuntimeError('Staged paths differ from verified pack output')
            git(work, 'commit', '-m', 'docs(art): publish verified PREP-07 swallow candidate binaries')
            commit = git(work, 'rev-parse', 'HEAD')
            # Fast-forward only. Reject concurrent changes; no force or automatic rebase.
            git(work, 'push', 'origin', 'HEAD:refs/heads/main')
        else:
            commit = head
        remote = git(work, 'ls-remote', 'origin', 'refs/heads/main').split()[0]
        if remote != commit:
            raise RuntimeError('Remote changed; verify current main before retrying')
        git(repo, 'worktree', 'remove', str(work))
        temp.rmdir()
        return {'status': 'VERIFIED_REMOTE_CANDIDATE', 'commit': commit, 'new_files': paths, 'runtime_changed': False, 'execution': 'HOLD'}
    except Exception:
        print('Preserved isolated worktree for inspection: ' + str(work), file=sys.stderr)
        raise


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('zip', type=Path)
    parser.add_argument('--repo-root', type=Path, default=Path.cwd())
    parser.add_argument('--publish', action='store_true', required=True)
    args = parser.parse_args()
    print(json.dumps(publish(args.repo_root, args.zip), indent=2))
