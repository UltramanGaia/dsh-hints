# 输入建议（Composer hints）

在一轮对话结束时，用会话自己的模型在后台生成 1–3 条“接下来可以这样问”的建议，居中显示在输入框正上方。点击后插入到光标处；如果输入框里正好是已选中的某条建议，则替换成新的一条。按 Tab 应用第一条。建议复用 `ctx.llm`，推理档压到模型最低档。

> DSH Web GUI 插件，同时包含 Host 半和浏览器半。

![输入框上方显示三条建议，右侧是换一批和自动推进按钮，自动推进的轮数弹窗居中显示](docs/screenshot.png)

## 界面

截图展示的是一轮回答结束后、输入框上方的一行建议：

- 三枚建议按钮按推荐顺序排列，整行在输入框上方居中；
- 第一条右侧的 `Tab` 标记是快捷键提示，只在编辑器获得焦点时出现；
- 圆形按钮是“换一批”，点击后把当前批次作为已拒绝内容交给模型重新生成；
- “自动推进”按钮打开一个居中的弹窗（约 340px 宽），用来选择轮数（正整数，无上限；成本自行控制），Esc、取消或点击遮罩均可关闭；开始后会在每轮结束后自动发送第一条建议。


## 行为

- **出现时机**：每轮对话结束（`turn/end`）后 Host 立即在后台生成，生成完成后才显示；生成期间不显示占位或“正在生成”提示。
- **显示位置**：输入框上方的 dock 行（`conversation.input.dock`），整行居中。
- **数量与顺序**：1–3 条，按模型推荐顺序排列；编辑器聚焦时第一条带 `Tab` 键提示（触屏上隐藏）。
- **点击建议**：
  - 如果当前输入框内容正好等于任意一条建议（说明刚选过），则**替换**为新建议；
  - 否则**插入到光标处**，不改动已有文字。点击不会抢走编辑器焦点，插入位置就是真实光标位置。
- **Tab**：输入框聚焦时应用第一条，规则与点击一致。草稿为空时即直接填入。
- **换一批**：建议行末端的刷新按钮把当前这批（以及本轮此前被换掉的）建议作为“已拒绝”反馈给模型，要求给出明显不同的选项，并过滤掉重复项。刷新期间按钮转圈并禁用。
- **自动推进**：建议行右侧的按钮打开一个居中的弹窗，用来设置轮数（正整数，无上限）。开始后每轮自动采用并发送第一条建议，显示“自动推进中 x/N”和停止按钮；发完最后一轮后显示“等待本轮回答 · N/N”，直到该轮回答结束并取到下一批建议才恢复普通建议行。进度持久化在 Host 的存储中，刷新、关闭标签页或重启后重新打开同一会话，会从已完成的轮次继续。遇到审批/提问、输入框有文字、长时间没有新建议或点击停止时结束。**它会代替你发送消息并消耗 token。**
- **隐藏**：Agent 运行中隐藏；生成失败或没有建议时不显示。
- **选中态**：当前草稿等于某条建议时，该条显示品牌色描边、混合背景、左侧圆点和加粗字重。
- **窄屏**：建议自动换行并保持居中；触屏点击目标至少 44px 高。

### 与 Goal 的配合

Goal 的自动续跑按轮次进行，每一轮都是一个独立的 turn。为避免在多轮 goal 中间生成没人会看到的建议：

- goal 是 `active`、continuation 为 `armed` 且还有剩余轮数时，`turn/end` 不生成（下一轮马上开始）；
- goal 变为 `paused` / `blocked` / `complete`、被 clear，或 continuation 被解除时生成一次；即使此时会话已经空闲、没有新的 `turn/end`，也会由 `goal/changed` 触发；
- 轮数上限导致的 `blocked` 同样会触发；
- 因 max tokens 结束、driver 自行停止但 goal 仍显示 `active` 时，也会生成一批。

## 安装

前置条件：

- 一个带 Web 界面的组合：Web GUI 或 Desktop。两者都运行完整的 Web 应用，`webServer` 等 Host 服务由组合自带，**不需要单独安装 webServer**。
- 已配置好可用的模型 provider 和凭据。
- 本目录在本机可访问（包含 `package.json`、`cordis.patch.yml`、`client.js`）。

### 从 npm 安装（包发布后）

包名是 `dsh-hints`。发布后可以让 Agent 调用 `plugin_manager` 的 `install_bundle`，`target` 填 `dsh-hints`（或 `dsh-hints@0.1.0` 精确版本），把包装入当前 profile 并选中对应 bundle。

Web 与 Desktop 的 profile 相互独立，两边需要各执行一次。

### 本地目录安装（开发）：Web GUI（`web` profile）

1. 用你平时的方式启动 Web，例如 `dsh web`。
2. 在左侧打开 **Plugins（插件）** → **Add plugin（添加插件）**。
3. 选择本目录的根目录，确认安装。
4. 安装完成后，插件页会出现“输入建议”行，行 id 为 `include:dsh-hints`，并默认启用。
5. 刷新浏览器页面，让新的 Client bundle 生效。
6. 打开任意会话，完成一轮对话即可在输入框上方看到建议。

> 让 Agent 代为安装也可以：调用 `plugin_manager` 的 `install_bundle`，`target` 填本目录的绝对路径。

### 本地目录安装（开发）：Desktop（`desktop` profile）

1. 打开 Desktop 应用本身，不要用浏览器访问它的端口。
2. 在同一个左侧边栏进入 **Plugins（插件）** → **Add plugin（添加插件）**。
3. 选择同一个本地目录。Desktop 会把它安装到保留的 `$DSH_HOME/profiles/desktop`，与 Web 的 `web` profile 互不继承；两个 profile 需要各装一次。
4. 安装完成后刷新 Desktop 窗口（或重启应用），让新的 Client bundle 生效。
5. 在插件页确认“输入建议”行已启用。

### 验证安装

- 插件页能看到“输入建议”行和对应图标；
- 完成一轮对话后，输入框上方出现 1–3 条建议；
- 点击建议能插入到光标处，按 Tab 应用第一条，行末“换一批”按钮可用。

## 工作原理

### Host 半（`index.js`）

- 监听 `session/event` 的 `turn/end`，跳过 subagent 会话，用 `queueMicrotask` 启动后台生成。
- 生成时：
  - 从该会话最近一次 `request/header` 取出实际使用的 `provider` / `model`；
  - `ctx.llm.resolveModelInfo()` 读取模型能力，取 `reasoning.efforts[0]`（最弱档）作为 `reasoningEffort`；模型不提供档位时省略，走 provider 默认；
  - 取最近若干条 user/assistant 消息拼成上下文（单条 ≤1500 字符，总计 ≤6000 字符）；
  - 调用 `ctx.llm.stream()`，`maxTokens: 400`，要求只返回 JSON 字符串数组；
  - 解析、去重、清洗后最多保留 3 条。
- 点击“换一批”时，Host 把当前批次与本轮累计的已拒绝选项一起传给模型，要求避开这些内容；新结果会过滤掉重复项，若模型只重复了旧内容则保留原批次。
- 结果按 `session + turn` 缓存在 Host 内存中；同一轮多个标签页或刷新只调用一次模型。缓存最多保留 32 个会话。
- 若浏览器在 `turn/end` 落盘前就发起请求，Host 最多等待 5 秒让当前轮关闭。
- 子会话（`origin: subagent`）、没有发生过模型请求的会话不生成。

### 浏览器半（`client.js`）

- 注册到 `conversation.input.dock`（`order: 30`），位于输入框上方。
- 会话空闲时向 `POST /dsh-hints/suggest` 取回该轮缓存结果；运行中不请求并清空旧建议。
- 点击/Tab 通过 slot 提供的 `inputActions.captureInsertion()` / `insertText()` / `setDraft()` 修改草稿；用 `[data-composer-input]` 判断编辑器焦点、恢复焦点。
- 文案通过 `ctx.locale` 命名空间 `hints` 提供中英文；样式只使用 `--dsw-alias-*` 主题变量。

### 接口

```http
POST /dsh-hints/suggest
Content-Type: application/json

{ "sessionId": "session-..." }
```

`refresh` 设为 `true` 时表示“换一批”：Host 会带上本轮已拒绝的建议重新生成。

返回：

```json
{ "status": "ready", "turn": 3, "suggestions": ["...", "...", "..."] }
```

`status` 为 `ready` / `empty` / `pending` / `error`。接口要求已认证的 owner 请求；未认证返回 401，非 owner 返回 403，会话不活跃返回 404。响应 `cache-control: no-store`。

## 长度约束

| 项目 | 值 | 是否强制 |
|---|---|---|
| 每条建议提示词要求 | 少于 60 字符 | 仅提示词 |
| 每条建议硬上限 | 200 字符 | 是，超出丢弃 |
| 建议数量 | 最多 3 条 | 是 |
| 输出 token | 400 | 是 |
| 单条上下文消息 | 1500 字符 | 是 |
| 上下文总量 | 6000 字符 | 是 |
| 请求体 | 16 KiB | 是 |
| 已拒绝建议回传 | 最近 9 条 | 是 |
| 生成超时 | 30 秒 | 是 |

UI 超出宽度会省略号截断，悬停可看全文。

## 成本与数据

- 每完成一轮会多一次小模型请求：最低推理档、最多 400 输出 token，并使用会话原本的 provider/model 路由。
- 自动推进的每一轮都会真实发送一条用户消息，并各自触发一次建议生成。
- 每次点击“换一批”再加一次同规格请求；被拒绝选项最多保留最近 9 条随请求发送。
- 只把该会话最近的消息片段发送给该会话自己的模型服务，不发送到其他位置。
- 建议**不写入会话日志**，只存在 Host 内存；Harness 重启后按需重新生成。页面关闭后重新打开，会向 Host 取该轮缓存或按需生成。
- 不使用工具、不修改会话内容，也不会自行发送消息。

## 已知限制

- 需要带 Web 界面的组合（`webServer`）：Web 与 Desktop 都运行完整 Web 应用，因此都可用；纯 headless / CLI / ACP 没有该界面，Host 半不会激活。
- Desktop 使用独立 profile，需在 Desktop 中单独安装。
- 只在 Host 进程内缓存；重启、切换 Host 后需要重新生成。
- 生成失败时静默不显示，不提供重试按钮。
- Tab 只在输入框获得焦点时生效，避免劫持页面级键盘导航。
- 打开很久以前的空闲会话时，会在打开后按需生成一次。
- 在 goal 已经空闲时暂停它：Host 会在后台生成，但已打开的页面如果没有发生 running 状态变化，可能需要刷新或下一次会话活动才显示。
- 自动推进的轮次进度保存在 Host 的持久化存储里（`ctx.storage` 的 JSON backend，文件为 `~/.dsh/storages/dsh_hints_auto.json`，作用类似本地数据库）。记录包含轮数、已完成轮数、所属标签页和最后心跳时间：
  - 刷新页面、关闭标签页或重启 Host 后，重新打开同一会话会从已完成的轮次继续；
  - 多个标签页不会重复推进：只有持有记录的标签页会继续，25 秒没有心跳后其他标签页才可接管；
  - 记录 12 小时后过期；点击停止会立即删除记录；
  - 如果刷新后打开的是新会话，需要手动切回原会话。
- 它是用户显式开启的发送行为，不是 Goal 的替代品。

## 文件结构

```
index.js          Host 半：后台生成、缓存、HTTP 接口
client.js         浏览器半：dock 渲染、点击/Tab、样式与文案
cordis.patch.yml  插件行（id: dsh-hints）
locale/           Plugins 页面显示用的 en/zh 元数据
icon.svg          插件图标
package.json      包清单（dsh.bundle + dsh.client）
README.md         本文件
```

## 开发与调试

```bash
node --check index.js
node --check client.js
```

修改 `client.js` 后需要让 profile 重新组合（`set_plugin` 对应 `include:dsh-hints` 行并保持 `enabled: true`），再刷新页面；Host 改动会随重组立即生效。

### 打包与发布

没有编译步骤：Host 半和浏览器半都是直接发布的普通 ESM 文件。发布前检查包内容，然后推送：

```bash
npm pack --dry-run   # 确认文件清单
npm publish          # 需要先在本机 npm login
```

包名 `dsh-hints` 是无 scope 的公共包，`engines.dsh` 声明为 `^0.2.3-alpha.2`。

主要可调常量都在 `index.js` 顶部：`MAX_SUGGESTIONS`、`MAX_REJECTED`、`MAX_TRANSCRIPT_CHARS`、`MAX_MESSAGE_CHARS`、`GENERATION_TIMEOUT_MS`，以及 `generateSuggestions()` 里的 `maxTokens`。
