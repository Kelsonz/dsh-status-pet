# Changelog

## 0.1.1 — 2026-12-22

- 更换默认「完成后」可莉形象：用官方表情「可莉-好耶」做成 64×64 像素风、8 帧蹦跳 GIF，设置页的 64px 预览更清楚；在状态行仍按 16×16 显示。
- 更新 `pets/klee/pet.json` 署名与 [NOTICE.md](./NOTICE.md)。

## 0.1.0 — 2026-12-20

首个公开版本。

### 功能

- 在「深度求索中，用时 …」状态行末尾显示 16×16 的像素桌宠；默认形象为可莉 GIF（7 帧跑步循环、透明底）。
- 在完成的 Turn 操作行末尾（用量、时间后面）显示完成状态形象；可莉的完成图是一张 4 帧挥手 GIF（Codex Anime Pets）。
- 形象包目录 `pets/<id>/pet.json`，支持 `running` / `done` 两个状态的图片；`scripts/build-pets.mjs` 把全部形象内嵌进 `client.js`。
- 独立的 **设置 → 状态桌宠** 页面：运行中 / 完成后两张卡片，各有实时预览、形象包选择、上传自定义图片（≤ 1 MiB，存浏览器 localStorage）和「恢复形象包」。
- 多个形象时，点击桌宠区域可在该状态的形象间循环切换。
- 提供 `scripts/add-pet.mjs <id> "<名字>" <running> [done]` 快速添加形象包。
- 图片以 data URL 内嵌，不新增请求。

### 验证

- 在 DeepSeek Harness 0.3.0-rc.4 中确认：运行中状态行末尾出现可莉、Turn 结束后随状态行消失、完成后用量/时间后面出现完成状态可莉。
- `设置 → 状态桌宠` 独立页的预览、形象包选择、上传自定义图片、恢复形象包已通过离线检查与独立浏览器审计。
- 离线检查：`node --check index.js && node --check client.js && node scripts/check.mjs`；GitHub Actions `check` 通过。
