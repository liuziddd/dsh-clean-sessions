# 兼容性说明（DSH 0.3.x 分支）

本仓库是 [MichengAI/dsh-archive-manager](https://github.com/MichengAI/dsh-archive-manager)（包名 `dsh-clean-sessions`）1.5.3 的兼容性分支，只为在 **DSH 0.3.0-rc.1** 上重新加载而改，界面与功能保持 1.5.3 原样。上游自 1.8.0 起新增的回收站、已读记录清理、多语言设置项等能力，本分支**不含**。

版本号 `1.5.4-dsh0.3.0`：`1.5.4` 表示兼容性补丁，`dsh0.3.0` 表示目标宿主，避免与上游 1.8.x 混淆。包名沿用 `dsh-clean-sessions`，与上游 npm 包 `@michengai/dsh-archive-manager` 不冲突。

## 为什么需要改

DSH 0.3.0-rc.1 的插件装载器会把 `engines.dsh` 与 `peerDependencies` 的范围当作硬性门槛。1.5.3 声明的是 `>=0.2.2-rc.1 <0.3.0-0`，在 0.3.0 上直接被判 `incompatible-version`，插件停用。仅放宽范围不够：宿主在 0.2.3 → 0.3.0 之间换掉了会话投影缓存 API。

## 改动清单

| 文件 | 改动 |
| --- | --- |
| `package.json` | `version` → `1.5.4-dsh0.3.0`；`engines.dsh` → `>=0.3.0-rc.1 <0.4.0-0`；15 个 `@deepseek-ai/*` peer 依赖 → `>=0.2.2-rc.1 <0.4.0-0`；`repository`/`homepage`/`bugs` 指向本仓库 |
| `lib/workspace.js` | `usableSessionListCache()` 由 `sessionProjectionCache.cachedSnapshot(header)` 改为 `checkpointRowsForHeader(header, { acceptLowerFormatVersion: true })`，再判 `Object.hasOwn(rows, "title")` |
| `lib/cache-rebuild.js` | `confirmColdCacheWrite()` 改为直接抛出「0.3.0 已移除冷缓存写入接口」——重建会话缓存功能不可用 |
| `lib/session-move.js` | 删除两处 `coldSnapshot()` 调用（移动前旧工作区、移动后新工作区），函数签名不变 |

`lib/client.js`、`locale/`、`assets/`、其余 host 侧代码均未改动。

## 三点 API 变化的依据

1. **`cachedSnapshot` → `checkpointRowsForHeader`**：0.3.0 的 `SessionProjectionCache` 只保留读取入口 `checkpointRowsFor(data)` 与 `checkpointRowsForHeader(header, options)`，返回「投影键 → `{ ver, seq, val }`」的检查点行；写入侧改为 `write(session)`。旧行可能由更早的格式版本写下，所以读取时要带 `acceptLowerFormatVersion: true`，否则默认拒绝。
2. **`coldSnapshot` 已删除**：0.3.0 没有「冷启动补算并写回」的公开入口，等价操作要打开会话数据、恢复 `Session`、`flush()`、再 `cache.write(session)`，会改动会话日志的恢复标记。为了一个「重建缓存」的辅助功能去改用户日志不划算，因此让它显式失败并说明原因，而不是假装成功。
3. **移动不再需要手动刷新缓存**：0.3.0 的缓存行身份由 `formatVersion`、`createdAt`、`cwd`、`isSeeded`（全量身份下还有 `inheritedEventCount`）共同决定，移动会话会改变头部里的 `cwd`，旧行此后永不命中、自动失效，下次冷读按日志重算。这正是 1.5.3 调 `coldSnapshot` 想达到的效果，现在由宿主自己保证。

## 已知限制

- 「重建会话缓存」功能会报错，不会静默失败；归档、彻底删除、会话移动、只读诊断不受影响。
- `usableSessionListCache()` 语义从「有快照且含 title」变为「有检查点行且含 title」。未含 `title` 与会话列表可用性之间没有必然联系，这里保持 1.5.3 的判断形状，避免改变删除前的可用性提示。
- 仅针对 0.3.0-rc.1 的 API 面验证；更高的 0.3.x 若再改投影缓存接口，需要重新核对 `checkpointRowsForHeader` 的选项。

## 验证状态

- `engines.dsh` 与 peer 范围放宽后，打包与安装链路可用，profile 中该 bundle 行不再报 `incompatible-version`。
- 构建产物来自 1.5.3 的上游 tarball，仅上述三个 `lib/*.js` 与 `package.json` 不同；可用 `npm pack` 等工具与本仓库对比。
- 应用内运行时行为（重启后加载、归档/删除/移动实操）以本机 DSH 0.3.0-rc.1 实测为准，本文件不预先宣称通过。

## 安装

在 DSH 0.3.x 的 profile 里把依赖指向本仓库或本地 tarball：

```json
"dependencies": {
  "dsh-clean-sessions": "file:/path/to/dsh-clean-sessions-1.5.4-dsh0.3.0.tgz"
}
```

上游原版的安装与使用说明仍适用于本分支，见 [README.zh-CN.md](README.zh-CN.md)。

## 许可

Apache-2.0，见 [LICENSE](LICENSE)。改造部分版权归本仓库维护者；原始实现版权归 MichengAI。