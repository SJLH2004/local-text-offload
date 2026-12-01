---
name: local-text-offload
description: Offload mechanical, batch text work to a local Ollama model — saves cloud quota and keeps the content on-device. Ships a dependency-free CLI with chunking and a quality checklist for batch rewrites, format normalisation, field extraction, summarisation, tagging and translation.
whenToUse: 用户要求批量处理文本、要求内容只在本地处理、或明确要节省云端模型用量时
---

# 本地模型文本外包

## 为什么这么做

云端模型按 token 计费。机械性文本活——同一指令套多段、字段抽取、格式统一——
本机 4B 模型就能干，边际成本为零，而且内容不出本机。云端模型只留给出判断、
写定稿、多步推理。

## 什么时候用

- 一批文本套同一个指令：改写、润色、统一格式、改语气
- 从大段文字里抽字段：人名、日期、金额、地点、单位
- 分段摘要、逐条打标分类
- 内容敏感、不方便外发的材料

## 什么时候不用（硬性）

- **事实类定稿**：正式文书、要交的材料。本地小模型会改写事实、漏句，
  最终稿必须走云端模型 + 人工复核
- 需要判断、推理、多步规划的任务
- 输入只有一两句——调用开销比直接写还大
- 对文采、风格有明确要求的创作

## 怎么调用

**推荐：用 `--out` 写文件再读，不要依赖 stdout。** 某些宿主会提前关闭子进程的
stdout 管道，直接输出可能丢结果或报 EPIPE。

```powershell
$wrap = "<本技能目录>\scripts\local-text.ps1"
$out  = Join-Path $env:TEMP 'lt-result.txt'
Remove-Item $out -Force -ErrorAction SilentlyContinue

powershell.exe -NoProfile -ExecutionPolicy Bypass -File $wrap `
  --task "把下面每段改写成规范书面语，保持原意，不添加信息" `
  --file "输入.txt" `
  --out  $out

Start-Sleep -Milliseconds 500
Get-Content $out -Raw -Encoding UTF8
```

有 Node.js 时也可以直接跑（不需要 PowerShell 包装）：

```bash
node scripts/local-text.mjs --task "统一成书面语" --file in.txt --out out.txt
```

没有现成输入文件时，先把文本落盘再传：

```powershell
$text | Set-Content "$env:TEMP\in.txt" -Encoding UTF8
```

### 参数

| 参数 | 说明 |
|---|---|
| `--task` | 必填，给模型的处理指令 |
| `--file` | 输入文件；省略则读 stdin |
| `--out` | 输出文件，**推荐总是给** |
| `--model` | 默认 `qwen3:4b`；按 `ollama list` 改成你本地实际有的模型名 |
| `--chunk` | 单块字符上限，默认 3000，长文档自动分段 |
| `--think` | 打开思考模式，更慢，复杂任务更稳 |

环境变量 `OLLAMA_BASE` 可覆盖默认地址 `http://127.0.0.1:11434`。

## 质量把关（每次必做）

本地模型不是云端模型的平替，必须验：

1. **看段落数**：输入 N 段，输出必须还是 N 段。少了就是漏处理，重跑。
2. **抽样对照**：随机抽 2–3 条跟原文逐字比，看有没有加料、改事实、漏句。
3. **事实不落地**：人名、日期、数字、条款编号，本地结果只当草稿，交付前必须复核。
4. **跑偏就承认**：指令没吃透就改指令重跑，不要把勉强能看的输出当成果。

## 指令怎么写

- 一次一个动作。「改成书面语」和「顺便摘要」不要塞进同一条。
- 收尾加一句「只输出结果，不要解释」，否则模型会先分析再给答案。
- 要固定格式时给一条样例。
- 长文档交给 `--chunk` 分段，别指望它一次吞下万把字。

## 排错

| 现象 | 处理 |
|---|---|
| 连接失败 | `curl http://127.0.0.1:11434/api/version`；不通就先启动 Ollama（`ollama serve` 或用你注册的服务） |
| 模型不存在 | `ollama list` 看实际模型名；`ollama pull <名字>` 拉取 |
| 输出为空 | 确认用了 `--out`，并等 500 ms 再读文件 |
| 速度慢 | 首次请求要加载模型；大模型显存不够会部分溢出到 CPU |
| 输出中英混杂 / 乱码 | 输入文件不是 UTF-8；统一用 `-Encoding UTF8` 落盘 |

## 成本对照

| 方式 | 花钱 | 速度 | 质量 |
|---|---|---|---|
| 本机 4B | 0 | 几十 tok/s，首次加载慢 | 机械活够用 |
| 本机 9B（量化） | 0 | 慢一些，显存吃紧 | 代码 / agent 更强 |
| 云端模型 | 计费 | 快 | 明显更强 |

判断标准：**这段活出错后你能不能一眼看出来**。能看出来的，交给本地；
看不出来的，别省这个钱。

## 客户端接入

把豆包、WorkBuddy 这类云端应用接到本机模型，需要它支持自定义 OpenAI 兼容
端点；不支持的应用没有绕过办法。具体配置与常见坑见
[`references/clients.md`](references/clients.md)。
