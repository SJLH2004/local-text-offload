# local-text-offload

[![CI](https://github.com/SJLH2004/local-text-offload/actions/workflows/ci.yml/badge.svg)](https://github.com/SJLH2004/local-text-offload/actions/workflows/ci.yml)
![CI coverage](https://img.shields.io/badge/CI-Linux%20%2B%20Windows-informational)
![Node](https://img.shields.io/badge/node-18%2B-green)
![License](https://img.shields.io/badge/license-MIT-blue)

**把机械性的批量文本活交给本机 Ollama 模型：不花额度，内容不出本机。**

*Offload mechanical, batch text work to a local model — zero marginal cost,
nothing leaves the machine.*

### English overview

A zero-dependency Node CLI that sends batch text work — uniform rewriting, field extraction,
summaries, tagging, translation — to a local Ollama model. Chunk by blank lines, write output
to a file, guard against thinking-mode token burn-out, and verify quality with a checklist.

---

## 为什么

云端模型按 token 计费。而「同一指令套多段、字段抽取、格式统一、分段摘要」
这类活，本机 4B 模型就够用，边际成本为零。云端模型留给真正需要判断力的部分。

这个仓库只有一件事：**一个可靠的调用器 + 一套质量把关方法**。

## 什么时候该用

- 一批文本套同一个指令：改写、润色、统一格式、改语气
- 从大段文字里抽字段：人名、日期、金额、地点
- 分段摘要、逐条打标分类
- 内容敏感、不方便外发的材料

**不该用的场合**：正式文书定稿、需要推理与多步规划的任务、只有一两句的输入、
对文采有明确要求的创作。本地小模型会改写事实、漏句，**结论必须人工复核**。

## 安装

```bash
# 1. Ollama
#    https://ollama.com/download
ollama pull qwen3:4b          # 或任意你想要的模型

# 2. 本工具只用 Node 内置模块，无需 npm install
node --version                # 需要 18+
```

## 快速开始

```bash
node scripts/local-text.mjs \
  --task "把下面每段改写成规范书面语，保持原意，不添加信息" \
  --file input.txt \
  --out result.txt
```

也可以从 stdin 读：

```bash
cat input.txt | node scripts/local-text.mjs --task "提取所有人名和日期"
```

Windows 下如果调用方是 agent shell（stdout 是管道），建议走 PowerShell 包装层，
它会先收集子进程输出再转发，避免丢结果：

```powershell
powershell.exe -NoProfile -ExecutionPolicy Bypass -File scripts\local-text.ps1 `
  --task "统一成书面语" --file input.txt --out result.txt
```

### 参数

| 参数 | 说明 |
|---|---|
| `--task` | 必填，处理指令 |
| `--file` | 输入文件；省略则读 stdin |
| `--out` | 输出文件；**推荐总是给** |
| `--model` | 模型名，默认 `qwen3:4b`，按 `ollama list` 改 |
| `--chunk` | 单块字符上限，默认 3000，长文按空行分段 |
| `--think` | 打开思考模式（更慢、更稳） |

环境变量 `OLLAMA_BASE` 可覆盖默认地址 `http://127.0.0.1:11434`。

## 质量把关（每次必做）

本地模型不是云端模型的平替：

1. **看段落数**：输入 N 段，输出必须还是 N 段，少了就是漏处理
2. **抽样对照**：随机抽 2–3 条与原文逐字比，查加料 / 改事实 / 漏句
3. **事实不落地**：人名、日期、数字、条款编号只当草稿，交付前复核
4. **跑偏就承认**：指令没吃透就改指令重跑，别把勉强能看的输出当成果

## 指令怎么写

- 一次一个动作，不要一条指令里塞两件事
- 收尾加「只输出结果，不要解释」
- 要固定格式时给一条样例
- 长文用 `--chunk` 分段

## 自测

```bash
node --check scripts/local-text.mjs
node selftest.mjs
```

`selftest.mjs` 不需要 Ollama 在跑：它验证参数校验、空输入、文件缺失、以及
连不上模型时给出清晰报错（而不是崩栈）。

## 把云端客户端接到本机模型

见 [`references/clients.md`](references/clients.md)：OpenAI 兼容端点、思考模式
吞输出的坑、局域网开放与风险提示。

## 许可

MIT —— 见 [LICENSE](LICENSE)。