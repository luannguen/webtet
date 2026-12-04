// Phase 5: Deterministically generate forma-tooling-266/manifest.json with pinned upstream provenance & SHA-256 inventory.
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(HERE, '..');

function walkFiles(dir) {
  const out = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (entry.name.startsWith('.tmp') || entry.name === 'manifest.json') continue;
    const full = join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walkFiles(full));
    else out.push(full);
  }
  return out.sort();
}

const files = walkFiles(ROOT).map((abs) => {
  const buf = readFileSync(abs);
  return {
    path: relative(ROOT, abs).replace(/\\/g, '/'),
    bytes: statSync(abs).size,
    sha256: createHash('sha256').update(buf).digest('hex'),
  };
});

const manifest = {
  schemaVersion: '1.0.0',
  taskId: 'LX-FORMA-01',
  branch: 'prep/265-visual-verified',
  baselineHead: '26c4f3a97d5117633328fcd140c67ddd68cbe167',
  gates: {
    SOURCE_COMPLETE: false,
    ART_COMPLETE: false,
    PRODUCTION_READY: false,
    EXECUTION: 'HOLD',
  },
  upstreamTool: {
    name: 'forma',
    repository: 'https://github.com/wrong-nebula/forma.git',
    declaredVersion: '0.4.4',
    pinnedCommitSha: 'f5cb42d815fbd62818d0bb5935a55d00fd4b772e',
    tagV044CommitSha: '2634f25098eb0bb8e44aa1da95f8e48b66496e2b',
    license: 'GPL-3.0-or-later',
    cargoLockExternalCrates: 14,
    buildScriptsFound: 0,
    distributionPolicy: 'ISOLATED_SIBLING_WORKSPACE_ONLY_NEVER_VENDORED_OR_BUNDLED',
    nativeBuild: {
      compiler: 'rustc 1.100.1 (20ddd0171 2026-11-25) x86_64-pc-windows-msvc',
      buildCommand: 'cargo build --release --locked --offline',
      formaExeBytes: 2623488,
      formaExeSha256: 'b15ce406e0af8c1c69aab08ca68a993c7179e7145c33837e2f4837028330f923',
      formaMcpExeBytes: 2700288,
      formaMcpExeSha256: '54516573e5ac9668cd64d1926e7732efaaf26ff39d5b482d852e222026013428',
      committedToRepo: false,
    },
    wasmFallback: {
      repoWasmSha256: '7dece9cf925a7bedf5a98f48c5b5afca0a5a768a53af1085748f44ccdd425766',
      npmPackage: 'forma-3d@0.4.4',
      npmIntegrity: 'sha512-Z255kLMtvDoDUHlQnFrJuqhr0kQjpT5X6bWG9Lf/RbB72nWEL1jnlcehKLijW8lLwer8ji+UEmvMXxwyAGJqlQ==',
      npmWasmSha256: '23c322d87e1883920bd03116507a3695eed13efe6a478f6f3372c5778a9b7347',
      note: 'npm forma-3d@0.4.4 corresponds to tag v0.4.4 (2634f250) prior to PR #109 Layer A lint; native CLI from pinned commit f5cb42d8 is primary.',
      committedToRepo: false,
    },
    mcpIntegration: {
      stdioVerified: true,
      globalSettingsModified: false,
      defaultInvocationMode: 'CLI via scripts/forma-adapter.mjs',
      localTemplate: 'mcp-config.local.example.json',
    },
  },
  runtimeBoundary: {
    packageJsonModified: false,
    threeJsRuntimeModified: false,
    canonicalPhoenixGlbModified: false,
    canonicalPhoenixBlob: '3555e91150ac94ece0b6d8e888fb2a3d6996a62b',
  },
  recommendation: 'ADOPT_OFFLINE_TOOLING',
  recommendationScope: 'Adopt strictly as optional offline static geometry & QA authoring tool (pavilion roof architecture, rigid collision fixtures, static mesh lint); keep Blender/Three.js/Node pipeline for rigged creatures, animations, painterly PBR textures, and animated triangle QA.',
  inventory: files,
};

writeFileSync(join(ROOT, 'manifest.json'), JSON.stringify(manifest, null, 2) + '\n');
console.log(`Wrote manifest.json (${files.length} tracked files).`);
