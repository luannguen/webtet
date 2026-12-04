// Optional offline Forma CLI adapter (native preferred, pinned WASM fallback).
// Never imports Forma into production runtime; explicit local command only.
import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';

export const DEFAULT_NATIVE_BIN =
  process.env.FORMA_BIN || 'F:\\code duan\\forma-tooling-ws\\forma\\target\\release\\forma.exe';
export const DEFAULT_WASM_CLI =
  process.env.FORMA_WASM_CLI || 'F:\\code duan\\forma-tooling-ws\\forma\\bin\\forma.mjs';
export const DEFAULT_NPM_WASM_CLI =
  process.env.FORMA_NPM_WASM_CLI ||
  'F:\\code duan\\forma-tooling-ws\\npm-pinned\\node_modules\\forma-3d\\bin\\forma.mjs';

export function resolveBackend(preferred = 'native') {
  if (preferred === 'native' && existsSync(DEFAULT_NATIVE_BIN)) {
    return { kind: 'native', command: DEFAULT_NATIVE_BIN, prefixArgs: [] };
  }
  if (preferred === 'wasm-repo' && existsSync(DEFAULT_WASM_CLI)) {
    return { kind: 'wasm-repo', command: process.execPath, prefixArgs: [DEFAULT_WASM_CLI] };
  }
  if (preferred === 'wasm-npm' && existsSync(DEFAULT_NPM_WASM_CLI)) {
    return { kind: 'wasm-npm', command: process.execPath, prefixArgs: [DEFAULT_NPM_WASM_CLI] };
  }
  if (existsSync(DEFAULT_NATIVE_BIN)) {
    return { kind: 'native', command: DEFAULT_NATIVE_BIN, prefixArgs: [] };
  }
  if (existsSync(DEFAULT_WASM_CLI)) {
    return { kind: 'wasm-repo', command: process.execPath, prefixArgs: [DEFAULT_WASM_CLI] };
  }
  throw new Error('No verified local Forma executable found (set FORMA_BIN or FORMA_WASM_CLI).');
}

export function runForma(args, { input = null, backend = 'native', cwd = undefined, timeoutMs = 30000 } = {}) {
  const b = resolveBackend(backend);
  const fullArgs = [...b.prefixArgs, ...args];
  const t0 = performance.now();
  const res = spawnSync(b.command, fullArgs, {
    input: input ?? undefined,
    cwd: cwd ? resolve(cwd) : undefined,
    encoding: 'utf-8',
    timeout: timeoutMs,
    windowsHide: true,
    maxBuffer: 16 * 1024 * 1024,
  });
  const elapsedMs = Number((performance.now() - t0).toFixed(2));
  return {
    ok: res.status === 0,
    exitCode: res.status,
    backend: b.kind,
    command: [b.command, ...fullArgs],
    elapsedMs,
    stdout: res.stdout || '',
    stderr: res.stderr || '',
    error: res.error ? String(res.error.message || res.error) : null,
  };
}

export function evalFormaScript(scriptPath, options = {}) {
  const args = ['eval'];
  if (options.strict === false) args.push('--no-strict');
  else args.push('--strict');
  if (options.unit) args.push('--unit', options.unit);
  if (options.scene) args.push('--scene');
  if (options.critique) args.push('--critique');
  if (options.json) args.push('--json');
  if (options.out) args.push('--out', resolve(options.out));
  if (options.render) args.push('--render', resolve(options.render));
  if (options.size) args.push('--size', String(options.size));
  if (options.view) args.push('--view', options.view);
  if (options.draw) args.push('--draw', resolve(options.draw));
  args.push(resolve(scriptPath));
  return runForma(args, { backend: options.backend || 'native' });
}

export function lintFormaScript(scriptPath, { json = true, rawBox = false, backend = 'native' } = {}) {
  const args = ['lint'];
  if (json) args.push('--json');
  if (rawBox) args.push('--raw-box');
  args.push(resolve(scriptPath));
  const res = runForma(args, { backend });
  let parsed = null;
  if (json && res.stdout.trim()) {
    try {
      parsed = JSON.parse(res.stdout);
    } catch {
      parsed = null;
    }
  }
  return { ...res, report: parsed };
}
