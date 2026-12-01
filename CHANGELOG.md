# Changelog

## v1.0.0 — 2026-12-01

首次公开。

- `scripts/local-text.mjs` —— 零依赖 CLI：`--task` 指令、`--file`/stdin 输入、
  `--model` 选择模型、`--chunk` 按空行分段、`--out` 落盘输出、`--think` 思考模式；
  `OLLAMA_BASE` 可覆盖默认地址。stdout 被宿主提前关闭时降级为可读报错而非崩栈。
- `scripts/local-text.ps1` —— PowerShell 包装层：优先用 PATH 上的 `node`，
  没有则回退到宿主自带的 Electron 运行时；先收集子进程输出再经管道转发，
  避免 agent shell（stdout 是管道）丢结果。
- `SKILL.md` —— 使用边界、固定调用写法、质量把关清单、排错表。
- `references/clients.md` —— 把云端客户端接到本机模型的配置、思考模式吞输出的
  坑、局域网开放与风险提示。
- `selftest.mjs` —— 不需要 Ollama：参数校验、空输入、文件缺失、
  连接失败四条路径。
