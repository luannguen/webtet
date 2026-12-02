"""Verify/import the exact PREP-07 ZIP; no runtime writes. Python 3.9+ stdlib."""
import argparse, hashlib, json, sys, zipfile
from pathlib import Path

PREFIX = 'swallow-motion-265/'
BASE = Path('docs/art-references/loc-xuan-v2/production-sources/motion-prep-265/swallow-motion-265')
RENAME = {'README.md': 'candidate-pack-README.md', 'pack-manifest.json': 'candidate-pack-manifest.json'}


def sha(data):
    return hashlib.sha256(data).hexdigest()


def inspect_pack(zip_path, expected):
    records = {f['path']: f for f in expected['files']}
    assert expected['stage'] == 'PREP-07' and expected['status'] == 'CANDIDATE_HOLD'
    assert len(records) == len(expected['files']) == 14
    assert all(Path(n).name == n and '/' not in n and '\\' not in n for n in records)
    required = {PREFIX + n for n in records} | {PREFIX + 'pack-manifest.json'}
    with zipfile.ZipFile(zip_path) as z:
        names = z.namelist()
        if len(names) != len(required) or set(names) != required:
            raise ValueError('Unexpected, missing or duplicate ZIP members')
        manifest = z.read(PREFIX + 'pack-manifest.json')
        if json.loads(manifest) != expected:
            raise ValueError('ZIP manifest differs from trusted repository manifest')
        result = {}
        for name, row in records.items():
            info = z.getinfo(PREFIX + name)
            if info.file_size != row['bytes'] or (info.external_attr >> 16) & 0o170000 == 0o120000:
                raise ValueError('Wrong length or symlink: ' + name)
            data = z.read(info)
            if sha(data) != row['sha256']:
                raise ValueError('Wrong SHA-256: ' + name)
            result[RENAME.get(name, name)] = data
        result[RENAME['pack-manifest.json']] = manifest
    return result


def import_pack(zip_path, repo_root, apply=False):
    dest = (repo_root / BASE).resolve()
    expected = json.loads((dest / 'candidate-pack-manifest.json').read_text(encoding='utf-8'))
    result = inspect_pack(zip_path, expected)
    pending = []
    for name, data in result.items():
        path = dest / name
        if path.is_symlink() or (path.exists() and path.read_bytes() != data):
            # The trusted manifest is semantically compared above; retain its canonical repository bytes.
            if name == 'candidate-pack-manifest.json' and not path.is_symlink() and json.loads(path.read_bytes()) == expected:
                continue
            raise ValueError('Refuse to overwrite different file: ' + str(path))
        if not path.exists():
            pending.append((path, data))
    if apply:
        for path, data in pending:
            with path.open('xb') as f:
                f.write(data)
    return {'status': 'VERIFIED_AND_IMPORTED' if apply else 'VERIFIED_DRY_RUN', 'verified_zip_members': len(result), 'new_files': [str(p.relative_to(repo_root.resolve())).replace('\\','/') for p, _ in pending], 'runtime_changed': False}


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('zip', type=Path)
    parser.add_argument('--repo-root', type=Path, default=Path.cwd())
    parser.add_argument('--apply', action='store_true')
    args = parser.parse_args()
    try:
        print(json.dumps(import_pack(args.zip, args.repo_root, args.apply), indent=2))
    except (ValueError, OSError, AssertionError, KeyError, zipfile.BadZipFile) as exc:
        print('IMPORT_FAILED: ' + str(exc), file=sys.stderr)
        sys.exit(1)
