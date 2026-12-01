# Contributing

欢迎 issue 和 PR。这个工具刻意保持**零依赖**——只用 Node 内置模块，
不引入 npm 包。请保持这一点。

## 提交前

```bash
node --check scripts/local-text.mjs
node selftest.mjs
```

`selftest.mjs` 不需要 Ollama 在跑。

## 约定

1. **零依赖**：只用 `node:fs` / `node:child_process` 这类内置模块。
2. **输出优先落盘**：默认行为保持「给 `--out` 就写文件」，stdout 是兜底。
3. **报错要可读**：连接失败、模型不存在、输入为空，都要给出人能直接照做的提示，
   禁止把原始堆栈直接抛给用户。
4. **分段要可预测**：`--chunk` 按空行分段；改分段逻辑必须保证输入 N 段输出 N 段
   的对应关系不丢。
