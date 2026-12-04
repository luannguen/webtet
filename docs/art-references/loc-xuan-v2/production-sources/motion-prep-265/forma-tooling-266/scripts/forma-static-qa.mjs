// Phase 3D: Standalone offline static geometry QA validator powered by Forma + independent GLB auditor.
// Usage: node forma-static-qa.mjs <script.forma> [--out-report path.json] [--scene]
// SCOPE BOUNDARY: Static rigid geometry ONLY. Never validates animated skinning, CCD, or visual art quality.
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { evalFormaScript, lintFormaScript } from './forma-adapter.mjs';
import { auditGlbGeometry, sha256Hex } from './glb-inspector.mjs';

export function runStaticGeometryQa(scriptPath, { scene = true, backend = 'native' } = {}) {
  const absScript = resolve(scriptPath);
  const tmpDir = join(dirname(absScript), `.tmp-static-qa-${process.pid}`);
  mkdirSync(tmpDir, { recursive: true });
  try {
    const glbA = join(tmpDir, 'out-a.glb');
    const glbB = join(tmpDir, 'out-b.glb');
    const evA = evalFormaScript(absScript, { strict: true, critique: true, scene, out: glbA, backend });
    const evB = evalFormaScript(absScript, { strict: true, scene, out: glbB, backend });
    const lint = lintFormaScript(absScript, { json: true, backend });

    let glbAudit = null;
    let deterministic = false;
    if (evA.ok && evB.ok) {
      glbAudit = auditGlbGeometry(glbA);
      deterministic = sha256Hex(readFileSync(glbA)) === sha256Hex(readFileSync(glbB));
    }

    const clearances = [...evA.stdout.matchAll(/clearance\(([^)]+)\):\s+(\w+)(?:\s+min_dist=([0-9.]+))?/g)].map((m) => ({
      pair: m[1],
      status: m[2],
      minDist: m[3] !== undefined ? Number(m[3]) : 0,
    }));

    const checks = {
      strictManifoldPass: evA.ok,
      lintClean: Boolean(lint.report?.clean),
      independentWatertight: Boolean(glbAudit?.weldedTopology.watertight),
      zeroNonFinitePositions: glbAudit ? glbAudit.nonFinitePositions === 0 : false,
      zeroNonUnitNormals: glbAudit ? glbAudit.nonUnitNormals === 0 : false,
      deterministicGlbBytes: deterministic,
    };
    const passed = Object.values(checks).every(Boolean);

    return {
      tool: 'forma-static-qa',
      scope: 'STATIC_RIGID_GEOMETRY_ONLY',
      animationValidationClaimed: false,
      disclaimer:
        'Static geometry topology, clearance, lint, and GLB export check only. Does NOT prove animated collision-free motion, continuous triangle CCD, skin deformation safety, or visual/art approval.',
      script: absScript,
      backend: evA.backend,
      passed,
      checks,
      elapsedMs: evA.elapsedMs,
      clearances,
      lintReport: lint.report,
      glbMetrics: glbAudit
        ? {
            byteLength: glbAudit.byteLength,
            sha256: glbAudit.sha256,
            meshes: glbAudit.meshes,
            vertices: glbAudit.totalVertices,
            triangles: glbAudit.totalTriangles,
            bboxMin: glbAudit.bboxMin,
            bboxMax: glbAudit.bboxMax,
            size: glbAudit.size,
            weldedTopology: glbAudit.weldedTopology,
          }
        : null,
      stderr: evA.stderr.trim() || null,
    };
  } finally {
    rmSync(tmpDir, { recursive: true, force: true });
  }
}

// Direct CLI entrypoint
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  const scriptArg = args.find((a) => !a.startsWith('-'));
  if (!scriptArg) {
    console.error('Usage: node forma-static-qa.mjs <script.forma> [--out-report path.json] [--no-scene]');
    process.exit(2);
  }
  const outIdx = args.indexOf('--out-report');
  const outReport = outIdx >= 0 ? args[outIdx + 1] : null;
  const scene = !args.includes('--no-scene');
  const rep = runStaticGeometryQa(scriptArg, { scene });
  if (outReport) {
    mkdirSync(dirname(resolve(outReport)), { recursive: true });
    writeFileSync(resolve(outReport), JSON.stringify(rep, null, 2) + '\n');
  }
  console.log(JSON.stringify({ passed: rep.passed, checks: rep.checks, scope: rep.scope }, null, 2));
  process.exit(rep.passed ? 0 : 1);
}
