import React, { useEffect, useState } from 'react';
import { seasonalEngine, type QualityLevel, type SceneLayerVisibility, type SeasonalSceneConfig } from '@animation/index';

interface VisualSceneEditorProps {
  config: SeasonalSceneConfig;
  onChangeQuality: (q: QualityLevel) => void;
}

const LAYER_LABELS: { key: keyof SceneLayerVisibility; label: string }[] = [
  { key: 'landscape', label: 'Núi Sơn Thủy' },
  { key: 'clouds', label: 'Mây lành' },
  { key: 'drum', label: 'Trống đồng' },
  { key: 'dragon', label: 'Rồng Lý–Trần' },
  { key: 'phoenix', label: 'Phượng Hoàng' },
  { key: 'swallows', label: 'Chim Én & Lạc' },
  { key: 'lanterns', label: 'Đèn lồng & Spill' },
  { key: 'blossoms', label: 'Hoa Đào & Mai' },
  { key: 'vfx', label: 'Hạt & Ánh kim' },
];

/**
 * LX-V2-07 Dev-Only Visual Scene Editor (never bundled in production via import.meta.env.DEV!).
 * Directly edits canonical SeasonalSceneConfig & single SeasonalExperienceEngine timeline,
 * supports layer isolation, lighting/parallax/wind/creature tuning, timeline seek/pause,
 * and schema-validated JSON export/import round-trip.
 */
export const VisualSceneEditor: React.FC<VisualSceneEditorProps> = ({ config, onChangeQuality }) => {
  const [open, setOpen] = useState(false);
  const [paused, setPaused] = useState(false);
  const [cycleSec, setCycleSec] = useState(0);
  const [jsonBuffer, setJsonBuffer] = useState('');
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    const id = window.setInterval(() => {
      setCycleSec(Number(seasonalEngine.getCurrentCycleTime().toFixed(1)));
      setPaused(seasonalEngine.isUserPaused());
    }, 180);
    return () => window.clearInterval(id);
  }, [open]);

  const togglePlay = () => {
    const next = !paused;
    seasonalEngine.setUserPaused(next);
    setPaused(next);
  };

  const handleSeek = (val: number) => {
    setCycleSec(val);
    seasonalEngine.seek(val);
  };

  const handleExport = () => {
    const out = seasonalEngine.exportConfigJson();
    setJsonBuffer(out);
    if (navigator.clipboard) {
      navigator.clipboard.writeText(out).catch(() => {});
    }
    setStatusMsg('Đã xuất JSON cấu hình (schema 2.3.0).');
  };

  const handleImport = () => {
    const res = seasonalEngine.importConfigJson(jsonBuffer);
    setStatusMsg(res.ok ? 'Đã áp dụng JSON hợp lệ vào engine.' : res.error ?? 'JSON lỗi.');
  };

  const handleReset = () => {
    seasonalEngine.resetConfig();
    setStatusMsg('Đã khôi phục cấu hình mặc định.');
  };

  return (
    <div className="fixed bottom-4 right-4 z-[80] font-sans text-xs text-[#FFF1D6]">
      {!open ? (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-[#E9B84D]/70 bg-[#220305]/95 px-4 py-2 font-semibold text-[#FFE4A0] shadow-[0_12px_28px_rgba(0,0,0,0.75)] hover:bg-[#46070B]"
        >
          <span>⚙</span>
          <span>Scene Editor (DEV)</span>
        </button>
      ) : (
        <aside
          aria-label="Lộc Xuân Dev Visual Scene Editor"
          className="flex max-h-[82vh] w-[340px] flex-col overflow-hidden rounded-2xl border border-[#E9B84D]/55 bg-[#1B0204]/96 shadow-[0_24px_60px_rgba(0,0,0,0.88)] backdrop-blur-md"
        >
          <div className="flex items-center justify-between border-b border-[#E9B84D]/25 px-4 py-3">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#E9B84D]">LX-V2.3.0 DEV TOOL</p>
              <h3 className="text-sm font-semibold text-[#FFF1D6]">Visual Scene Editor</h3>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="flex h-8 w-8 items-center justify-center rounded-full border border-[#E9B84D]/35 text-[#FFE4A0] hover:bg-[#46070B]"
              aria-label="Đóng Scene Editor"
            >
              ✕
            </button>
          </div>

          <div className="flex-1 space-y-4 overflow-y-auto p-4">
            {/* Timeline Play / Pause / Seek */}
            <section className="space-y-2 rounded-xl border border-[#E9B84D]/20 bg-[#2B0406]/75 p-3">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-[#FFE4A0]">Master Timeline (30s)</span>
                <button
                  type="button"
                  onClick={togglePlay}
                  className="rounded-md border border-[#E9B84D]/45 bg-[#4A080C] px-2.5 py-1 text-[11px] font-semibold text-[#FFE4A0]"
                >
                  {paused ? '▶ Play' : '⏸ Pause'}
                </button>
              </div>
              <label className="block">
                <div className="mb-1 flex justify-between text-[11px] text-[#FFF1D6]/75">
                  <span>Seek thời gian</span>
                  <span>{cycleSec.toFixed(1)}s / 30s</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={29.9}
                  step={0.1}
                  value={cycleSec}
                  onChange={(e) => handleSeek(Number(e.target.value))}
                  className="w-full accent-[#E9B84D]"
                />
              </label>

              <div className="grid grid-cols-4 gap-1.5 pt-1">
                {(['high', 'balanced', 'low', 'static'] as QualityLevel[]).map((q) => (
                  <button
                    key={q}
                    type="button"
                    onClick={() => onChangeQuality(q)}
                    className={`rounded-md border py-1 text-[11px] font-medium capitalize ${
                      config.quality === q
                        ? 'border-[#FFE4A0] bg-[#E9B84D] text-[#350507]'
                        : 'border-[#E9B84D]/25 bg-[#1D0305] text-[#FFF1D6]/80'
                    }`}
                  >
                    {q}
                  </button>
                ))}
              </div>
            </section>

            {/* Layer Visibility Toggles */}
            <section className="space-y-2 rounded-xl border border-[#E9B84D]/20 bg-[#2B0406]/75 p-3">
              <p className="font-semibold text-[#FFE4A0]">Lớp cảnh (Visibility)</p>
              <div className="grid grid-cols-2 gap-1.5">
                {LAYER_LABELS.map(({ key, label }) => (
                  <label key={key} className="flex cursor-pointer items-center gap-1.5 text-[11px]">
                    <input
                      type="checkbox"
                      checked={config.layers[key]}
                      onChange={(e) =>
                        seasonalEngine.updateConfig((prev) => ({
                          ...prev,
                          layers: { ...prev.layers, [key]: e.target.checked },
                        }))
                      }
                      className="accent-[#E9B84D]"
                    />
                    <span>{label}</span>
                  </label>
                ))}
              </div>
            </section>

            {/* Parallax & Camera Depth */}
            <section className="space-y-2 rounded-xl border border-[#E9B84D]/20 bg-[#2B0406]/75 p-3">
              <p className="font-semibold text-[#FFE4A0]">Mouse & Scroll Parallax</p>
              <label className="block">
                <div className="flex justify-between text-[11px]">
                  <span>Intensity</span>
                  <span>{config.parallax.intensity.toFixed(2)}</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={1.6}
                  step={0.05}
                  value={config.parallax.intensity}
                  onChange={(e) =>
                    seasonalEngine.updateConfig((prev) => ({
                      ...prev,
                      parallax: { ...prev.parallax, intensity: Number(e.target.value) },
                    }))
                  }
                  className="w-full accent-[#E9B84D]"
                />
              </label>
              <label className="block">
                <div className="flex justify-between text-[11px]">
                  <span>Damping (k)</span>
                  <span>{config.parallax.dampingK.toFixed(1)}</span>
                </div>
                <input
                  type="range"
                  min={2}
                  max={14}
                  step={0.4}
                  value={config.parallax.dampingK}
                  onChange={(e) =>
                    seasonalEngine.updateConfig((prev) => ({
                      ...prev,
                      parallax: { ...prev.parallax, dampingK: Number(e.target.value) },
                    }))
                  }
                  className="w-full accent-[#E9B84D]"
                />
              </label>
            </section>

            {/* Lighting, Spill, Wind & VFX */}
            <section className="space-y-2 rounded-xl border border-[#E9B84D]/20 bg-[#2B0406]/75 p-3">
              <p className="font-semibold text-[#FFE4A0]">Ánh sáng, Đèn lồng & Gió xuân</p>
              {[
                { key: 'lanternSpillIntensity' as const, label: 'Light Spill đèn lồng', min: 0, max: 1.5, step: 0.05 },
                { key: 'skyRaysIntensity' as const, label: 'Tia nắng xuân (Sky Rays)', min: 0, max: 1.5, step: 0.05 },
                { key: 'bloomIntensity' as const, label: 'Selective Gold Glow', min: 0, max: 1.2, step: 0.05 },
                { key: 'windMultiplier' as const, label: 'Gió xuân (Wind)', min: 0, max: 2.0, step: 0.1 },
              ].map((ctrl) => (
                <label key={ctrl.key} className="block">
                  <div className="flex justify-between text-[11px]">
                    <span>{ctrl.label}</span>
                    <span>{config.lighting[ctrl.key].toFixed(2)}</span>
                  </div>
                  <input
                    type="range"
                    min={ctrl.min}
                    max={ctrl.max}
                    step={ctrl.step}
                    value={config.lighting[ctrl.key]}
                    onChange={(e) =>
                      seasonalEngine.updateConfig((prev) => ({
                        ...prev,
                        lighting: { ...prev.lighting, [ctrl.key]: Number(e.target.value) },
                      }))
                    }
                    className="w-full accent-[#E9B84D]"
                  />
                </label>
              ))}
            </section>

            {/* Creatures Scale & Motion */}
            <section className="space-y-2 rounded-xl border border-[#E9B84D]/20 bg-[#2B0406]/75 p-3">
              <p className="font-semibold text-[#FFE4A0]">Linh vật (Rồng & Phượng)</p>
              <label className="block">
                <div className="flex justify-between text-[11px]">
                  <span>Tỉ lệ Rồng</span>
                  <span>{config.dragon.scale.toFixed(2)}×</span>
                </div>
                <input
                  type="range"
                  min={0.65}
                  max={1.35}
                  step={0.05}
                  value={config.dragon.scale}
                  onChange={(e) =>
                    seasonalEngine.updateConfig((prev) => ({
                      ...prev,
                      dragon: { ...prev.dragon, scale: Number(e.target.value) },
                    }))
                  }
                  className="w-full accent-[#E9B84D]"
                />
              </label>
              <label className="block">
                <div className="flex justify-between text-[11px]">
                  <span>Biên độ sóng Rồng (2.5D)</span>
                  <span>{config.dragon.bodyWaveAmplitude.toFixed(2)}</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={1.4}
                  step={0.05}
                  value={config.dragon.bodyWaveAmplitude}
                  onChange={(e) =>
                    seasonalEngine.updateConfig((prev) => ({
                      ...prev,
                      dragon: { ...prev.dragon, bodyWaveAmplitude: Number(e.target.value) },
                    }))
                  }
                  className="w-full accent-[#E9B84D]"
                />
              </label>
              <label className="block">
                <div className="flex justify-between text-[11px]">
                  <span>Tỉ lệ Phượng Hoàng</span>
                  <span>{config.phoenix.scale.toFixed(2)}×</span>
                </div>
                <input
                  type="range"
                  min={0.65}
                  max={1.35}
                  step={0.05}
                  value={config.phoenix.scale}
                  onChange={(e) =>
                    seasonalEngine.updateConfig((prev) => ({
                      ...prev,
                      phoenix: { ...prev.phoenix, scale: Number(e.target.value) },
                    }))
                  }
                  className="w-full accent-[#E9B84D]"
                />
              </label>
            </section>

            {/* JSON Schema Round-Trip */}
            <section className="space-y-2 rounded-xl border border-[#E9B84D]/20 bg-[#2B0406]/75 p-3">
              <p className="font-semibold text-[#FFE4A0]">Cấu hình JSON (Export / Import)</p>
              <div className="flex gap-1.5">
                <button
                  type="button"
                  onClick={handleExport}
                  className="flex-1 rounded-md border border-[#E9B84D]/45 bg-[#46070B] py-1.5 text-[11px] font-semibold text-[#FFE4A0]"
                >
                  Export JSON
                </button>
                <button
                  type="button"
                  onClick={handleImport}
                  className="flex-1 rounded-md border border-[#E9B84D]/45 bg-[#176C60]/60 py-1.5 text-[11px] font-semibold text-[#FFF1D6]"
                >
                  Import JSON
                </button>
                <button
                  type="button"
                  onClick={handleReset}
                  className="rounded-md border border-[#E9B84D]/30 bg-[#1D0305] px-2.5 py-1.5 text-[11px]"
                >
                  Reset
                </button>
              </div>
              <textarea
                value={jsonBuffer}
                onChange={(e) => setJsonBuffer(e.target.value)}
                rows={4}
                placeholder="Nhấn Export để xuất JSON hoặc dán JSON cấu hình tại đây..."
                className="w-full rounded-lg border border-[#E9B84D]/25 bg-[#120102] p-2 font-mono text-[10px] text-[#FFE4A0]"
              />
              {statusMsg && <p className="text-[11px] text-[#FFE4A0]">{statusMsg}</p>}
            </section>
          </div>
        </aside>
      )}
    </div>
  );
};
