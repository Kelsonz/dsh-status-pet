# 状态桌宠 · Status pet

[![check](https://github.com/Kelsonz/dsh-status-pet/actions/workflows/check.yml/badge.svg)](https://github.com/Kelsonz/dsh-status-pet/actions/workflows/check.yml)

给 DeepSeek Harness 对话里的「深度求索中，用时 …」状态行末尾加一只 **16×16 的像素桌宠**；Turn 完成后，在这一轮的操作行末尾（用量、时间后面）再显示它的**完成状态形象**。默认是可莉；**形象包放在 `pets/` 目录里，可以继续扩充其他角色**。有多个形象包时，点一下桌宠就能切换到该状态的下一个形象。

A standalone DeepSeek Harness Web UI plugin that appends a tiny 16×16 pixel pet after the blue "Deep diving for …" running-status row — and a done-state image after the completed Turn's usage/time. Pet packs live in `pets/` and can be extended; with more than one pack, click the pet to cycle through its state’s images.

## 截图

| 运行中 | 完成后 |
| --- | --- |
| <img src="assets/screenshot-running.png" width="360" alt="运行中：深度求索中状态行末尾的可莉"> | <img src="assets/screenshot-done.png" width="360" alt="完成后：用量、时间后面的可莉"> |


## 形象状态

| state | 显示位置 |
| --- | --- |
| `running` | 「深度求索中，用时 …」状态行末尾；Turn 结束后随状态行消失 |
| `done` | 完成的 Turn 操作行末尾，`用量 … 时间` 后面；老的 Turn 随操作行一起只在悬停时显示 |

- 每个状态可以单独配图（GIF / WebP / PNG / JPEG，≤ 1 MiB）。
- 形象包没有配 `done` 时，运行中的图也会用于完成状态。
- 纯 CSS：`::after` 挂在状态行的 running-content 容器 / 完成操作行的 endInfo 容器末尾，不往 React 的 DOM 里插节点，不受每秒计时重渲染影响。
- 在 **设置 → 状态桌宠** 里分别选择运行中、完成后的形象并查看预览；也可以给每个状态上传自定义图片。有多个形象包时，点桌宠那 **16 px 区域**也能快速切换对应状态；点击状态文字、用量、时间本身不会切换。
- 图片都以 data URL 内嵌在 `client.js` 中，不联网、不读会话数据、不注册 Host 服务或路由。

## 设置

打开 DSH 的 **设置 → 状态桌宠**（左侧独立入口，带桌宠图标）。页面上有「运行中」和「完成后」两张卡片，每张都有：

- **实时预览**：当前实际使用的 64×64 放大预览（原图 16×16）
- **形象包** 下拉：从 `pets/` 的形象里给这个状态选一张
- **选择自定义图片**：从本机选 GIF / WebP / PNG / JPEG（≤ 1 MiB），只替换该状态，保存在本浏览器 localStorage（`dsh.status-pet.custom.v1`）
- **恢复形象包**：删除该状态的自定义图片，回到所选形象包

两个状态互相独立、修改立即生效；有多个形象包时，点桌宠那 16px 区域仍可快速切换对应状态，设置页也会同步。形象包选择保存在 `dsh.status-pet.running.v1` / `dsh.status-pet.done.v1`；旧版本的单选值 `dsh.status-pet.selected.v1` 只作为运行中形象的初始回退值。

## 增加一个形象

最快的方式（自动建目录、写 `pet.json`、重新生成）：

```sh
# 只有运行图（完成状态也用这张）
node scripts/add-pet.mjs nahida "纳西妲" ~/Downloads/nahida.gif

# 分别给运行状态和完成状态配图
node scripts/add-pet.mjs nahida "纳西妲" ~/Downloads/nahida-running.gif ~/Downloads/nahida-done.gif
```

或者手动：

1. 新建 `pets/<id>/`（id 只能用小写字母、数字、`-`）。
2. 把图片放进去，例如 `pets/nahida/nahida-running.gif`、`pets/nahida/nahida-done.gif`。
3. 写 `pets/nahida/pet.json`：

   ```json
   {
     "name": { "zh": "纳西妲", "en": "Nahida" },
     "states": {
       "running": "nahida-running.gif",
       "done": "nahida-done.gif"
     },
     "credit": "来源或作者",
     "sources": ["https://…"]
   }
   ```

   `name` 也可以直接写成一个字符串；`states.running` 必填，`states.done` 可选。
4. 生成内嵌列表：`npm run build:pets`。
5. 重载插件：`plugin_manager` 的 `set_plugin` 把 `@local/dsh-status-pet` 设成 enabled `true`，或刷新 DSH 页面。

包含的默认形象：

| id | 名字 | 状态图片 | 来源 |
| --- | --- | --- | --- |
| `klee` | 可莉 / Klee | `pets/klee/klee-running.gif`（16×16，7 帧）· `pets/klee/klee-done.gif`（64×64，8 帧蹦跳「好耶」，以 16×16 显示） | [Tenor · Running Klee Pixelated Impact](https://tenor.com/view/running-klee-pixelated-impact-genshin-impact-klee-happy-klee-gif-12623999179863929764)；官方表情「可莉-好耶」像素化（[mihoyoemoji](https://github.com/zkz098/mihoyoemoji)） |

> 可莉图片为 Tenor 的同人像素表情及官方表情「可莉-好耶」的像素化改作；版权归原作者与米哈游所有，仅作个人非商业使用，详见 [NOTICE.md](./NOTICE.md)。

## 安装

从 GitHub 安装（本仓库根目录就是含 `package.json` 的插件目录）：

```sh
dsh plugin --profile desktop add github:Kelsonz/dsh-status-pet
```

也可以 DSH → 设置 → **插件** → **添加插件（本地目录）**，选择克隆下来的目录；或在 DSH 的 Plugins 页面添加 `github:Kelsonz/dsh-status-pet`。安装后自动启用。

要求：DeepSeek Harness `0.3.0-rc.4` 或更新版本，Web UI。

## 实现说明与限制

- 运行状态依赖内置标记 `[data-chat-running="true"]` 和 `runningContent` 类名 token（CSS Modules 的 hash 不固定，所以用 `[class*="runningContent"]`）。外加 `[data-chat-running="true"] > :last-child::after` 的兜底。
- 完成状态依赖 `[data-turn-tail]`、`data-clock="end"` 以及 `endInfo` 类名 token；同样有 `[data-clock="end"] > :last-child::after` 的兜底。
- 未来的 DSH 版本若改名，桌宠会静默消失，不会报错；更新 `client.js` 的 CSS 选择器即可。
- 状态行处于 `data-holding` 时整行 `visibility: hidden`，桌宠也会随之隐藏。
- 当前已在本机 DSH 0.3.0-rc.4 中验证：Turn 运行中状态行末尾出现运行中的桌宠；Turn 完成后操作行「用量 / 时间」末尾出现完成状态的可莉。
- 形象图片会 base64 内嵌，请控制在 1 MiB 内；大图会让 `client.js` 变大。

## 隐私与安全

纯前端：不联网、不读会话日志、无遥测、无 Host 注册。只有你在设置里主动选择自定义图片时，浏览器才读取那张本地图片并存入此浏览器的 localStorage。见 [SECURITY.md](./SECURITY.md)。

## 开发

```sh
node scripts/build-pets.mjs
node --check index.js && node --check client.js
node scripts/check.mjs
```

## 许可

插件**源代码与文档**采用 [MIT](./LICENSE) © 2026 Kelsonz。可莉图像素材（Tenor 的同人像素表情、官方表情「可莉-好耶」的像素化改作）以及 `icon.svg`、`assets/icon-180.png`、含该素材的截图**不在 MIT 授权范围内**，仅作个人非商业使用；详见 [NOTICE.md](./NOTICE.md)。
