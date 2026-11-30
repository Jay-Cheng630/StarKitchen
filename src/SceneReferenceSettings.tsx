import { useState } from "react";
import {
  localReference,
  referenceScenes,
  validateLocalImage,
  type LocalReference,
  type ReferenceScene,
} from "./local-reference";

export const sceneLabels: Record<ReferenceScene, string> = {
  basket: "空购物车",
  empty: "搜索与菜单空状态",
  orders: "订单等候与空状态",
  success: "真实提交成功提示",
  preparing: "已接单与准备中",
  completed: "订单已完成",
};
export default function SceneReferenceSettings({
  images,
  onChange,
  onError,
}: {
  images: Partial<Record<ReferenceScene, LocalReference>>;
  onChange: (scene: ReferenceScene, image: LocalReference | null) => void;
  onError: (message: string) => void;
}) {
  const [scene, setScene] = useState<ReferenceScene>("basket");
  const [source, setSource] = useState("");
  const [busy, setBusy] = useState(false);
  const current = images[scene];
  return (
    <section className="setting-block">
      <h2>每个时刻，一张合适的原图</h2>
      <p>
        独立配置六个场景。完整原图与来源只留在当前浏览器，不上传，不授予公开部署许可。未单独设置时沿用首页的场景选择或默认插画。
      </p>
      <label className="field">
        应用场景
        <select
          value={scene}
          disabled={busy}
          onChange={(event) => {
            setScene(event.target.value as ReferenceScene);
            setSource("");
          }}
        >
          {referenceScenes.map((key) => (
            <option key={key} value={key}>
              {sceneLabels[key]}
              {images[key] ? " · 已设置" : ""}
            </option>
          ))}
        </select>
      </label>
      <label className="field">
        该图片的来源或版权说明
        <input
          value={source}
          maxLength={1000}
          onChange={(event) => setSource(event.target.value)}
          placeholder="保留真实来源；不确定时明确注明"
          disabled={busy}
        />
      </label>
      <label className="field">
        为此场景导入完整原图
        <input
          type="file"
          accept="image/jpeg,image/png,image/webp,image/avif"
          disabled={busy}
          onChange={async (event) => {
            const input = event.currentTarget,
              file = input.files?.[0];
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
              };
              await localReference("write", next, scene);
              onChange(scene, next);
            } catch (error) {
              onError(
                error instanceof Error
                  ? error.message
                  : "场景原图未能保存，请重试。",
              );
            } finally {
              setBusy(false);
              input.value = "";
            }
          }}
        />
      </label>
      <p className="muted" role="status">
        已独立配置 {Object.keys(images).length} / 6 个场景。
        {current
          ? `当前：${current.name}；来源：${current.source}`
          : "此场景尚未单独导入。"}
      </p>
      {current && (
        <button
          className="outline"
          disabled={busy}
          onClick={async () => {
            setBusy(true);
            try {
              await localReference("delete", undefined, scene);
              onChange(scene, null);
            } catch {
              onError("场景图片未能移除，请重试。");
            } finally {
              setBusy(false);
            }
          }}
        >
          移除此场景原图
        </button>
      )}
    </section>
  );
}
