import { useState } from "react";
import {
  localReference,
  validateLocalImage,
  type LocalReference,
  referenceScenes,
  type ReferenceScene,
} from "./local-reference";
export default function LocalReferenceSettings({
  value,
  onChange,
  onError,
}: {
  value: LocalReference | null;
  onChange: (value: LocalReference | null) => void;
  onError: (message: string) => void;
}) {
  const [source, setSource] = useState(value?.source ?? "");
  const [busy, setBusy] = useState(false);
  const [scenes, setScenes] = useState<ReferenceScene[]>(value?.scenes ?? []);
  const sceneLabels = {
    basket: "空购物车",
    empty: "搜索与菜单空状态",
    orders: "订单空状态",
    success: "真实提交成功提示",
  };
  async function updateScenes(next: ReferenceScene[]) {
    setScenes(next);
    if (!value) return;
    setBusy(true);
    try {
      const changed = { ...value, scenes: next };
      await localReference("write", changed);
      onChange(changed);
    } catch {
      setScenes(value.scenes ?? []);
      onError("场景选择未保存，请重试。");
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="setting-block local-reference-settings">
      <h2>本机主题参考</h2>
      <p>
        将你依法取得且适用个人预览条件的星星人原图用于本机主题研究。保留原图、来源与水印，不代表获得公开部署许可。
      </p>
      <p className="muted">
        图片只存在此浏览器，不上传厨房、不进入 public、Git
        或部署包。换浏览器不会同步。移除后恢复原来的主题视觉。
      </p>
      <label className="field">
        原始来源或版权说明
        <input
          value={source}
          maxLength={1000}
          placeholder="可填写原始来源链接；未知时明确记为待补"
          onChange={(e) => setSource(e.target.value)}
        />
      </label>
      <fieldset className="reference-scenes">
        <legend>除首页外，也用于以下本机场景</legend>
        {referenceScenes.map((scene) => (
          <label key={scene}>
            <input
              type="checkbox"
              disabled={busy}
              checked={scenes.includes(scene)}
              onChange={(e) =>
                void updateScenes(
                  e.target.checked
                    ? [...scenes, scene]
                    : scenes.filter((x) => x !== scene),
                )
              }
            />
            {sceneLabels[scene]}
          </label>
        ))}
      </fieldset>
      <label className="field">
        导入完整原图（仅本机研究）
        <input
          type="file"
          accept="image/jpeg,image/png,image/webp,image/avif"
          disabled={busy}
          onChange={async (e) => {
            const file = e.target.files?.[0];
            if (!file) return;
            setBusy(true);
            try {
              await validateLocalImage(file);
              const next: LocalReference = {
                blob: file,
                name: file.name,
                source: source.trim() || "本机导入，原始来源待补",
                scope: "local-research",
                importedAt: new Date().toISOString(),
                scenes,
              };
              await localReference("write", next);
              onChange(next);
            } catch (error) {
              onError(
                error instanceof Error ? error.message : "本地图导入失败。",
              );
            } finally {
              setBusy(false);
              e.target.value = "";
            }
          }}
        />
      </label>
      {value && (
        <>
          <p className="muted">
            当前：{value.name}
            <br />
            来源：{value.source}
            <br />
            范围：本机研究；版权归原权利人。不代表获得公开发布授权。
          </p>
          <button
            className="outline"
            disabled={busy}
            onClick={async () => {
              setBusy(true);
              try {
                await localReference("delete");
                onChange(null);
              } catch {
                onError("参考图暂未移除，请重试。");
              } finally {
                setBusy(false);
              }
            }}
          >
            移除本机主题图
          </button>
        </>
      )}
    </div>
  );
}
