# 把云端客户端接到本机模型

目标：让豆包、WorkBuddy、各类 Chat 客户端使用本机的 Ollama 模型，而不是云端 API。

**前提**：客户端必须支持「自定义 OpenAI 兼容端点」。不支持的应用（多数手机端
App、在线办公助手）没有绕过办法——这不是配置问题。

## 两种端点

| 端点 | 说明 |
|---|---|
| `http://127.0.0.1:11434/v1` | Ollama 原生 OpenAI 兼容层 |
| `http://127.0.0.1:<网关端口>/v1` | 自建转发网关（可选） |

**关键差异**：Ollama 原生 `/v1` 在部分模型上会默认开启思考模式，思考内容走
`reasoning` 字段，`content` 是空的，于是不少客户端显示「空回复」。两种解法：

1. 客户端有「关闭推理 / reasoning off」开关的，关掉。
2. 在前面放一层转发，把请求补上 `reasoning_effort: none`，并原样转发流式响应。
   一个几十行的 Node/Python 反代就能做到，不需要复杂网关。

## 客户端配置（三步）

1. 提供商选「OpenAI 兼容 / 自定义」
2. 填 Base URL（上表两种之一）+ API Key（本地不校验，随便填如 `ollama`）
3. 手动添加模型 ID —— **必须和 `ollama list` 里的名字完全一致**（含冒号后的 tag）

## 局域网 / 手机接入

默认只监听 `127.0.0.1`，同网段其它设备连不上。要开放：

```powershell
# 1. 让 Ollama 监听所有网卡（Windows 用户环境变量）
[Environment]::SetEnvironmentVariable('OLLAMA_HOST', '0.0.0.0:11434', 'User')

# 2. 放行防火墙（管理员 PowerShell）
New-NetFirewallRule -DisplayName 'Ollama 11434' -Direction Inbound -Protocol TCP -LocalPort 11434 -Action Allow
```

> **风险**：同一 WiFi 下的任何设备都能用你的模型、也能看到你发的内容。
> 公共网络下不要开。用完记得删掉 `OLLAMA_HOST` 并删除防火墙规则。

## 排错

| 现象 | 处理 |
|---|---|
| 连不上 | `curl http://127.0.0.1:11434/api/version`；不通说明 Ollama 没起 |
| 客户端显示空回复 | 思考模式吃掉了输出预算 —— 关推理或加转发层（见上） |
| 模型列表为空 | `ollama list` 确认名字；客户端里手动添加 |
| 提示模型不存在 | 名字大小写、冒号后的 tag 必须与 `ollama list` 完全一致 |
| 局域网设备连不上 | 确认 `OLLAMA_HOST` 已设、防火墙规则已加、端口对 |
| 服务反复掉 | 用系统服务 / 计划任务托管 Ollama，或加一个定时健康检查 |
