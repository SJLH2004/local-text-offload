/**
 * 把一批文本活交给本地 Ollama 模型处理。
 *
 * 目的：机械性、可校验、批量的文本处理不必走云端模型，省额度，且内容不出本机。
 *
 * 用法：
 *   node local-text.mjs --task "把下面的文字改成书面语，保持原意" --file input.txt
 *   Get-Content input.txt -Raw | node local-text.mjs --task "提取所有人名和日期"
 *
 * 参数：
 *   --task     必填，给模型的处理指令
 *   --file     输入文件；省略则读 stdin
 *   --model    模型名，默认 qwen3:4b（按 ollama list 改成你本地有的）
 *   --chunk    单块字符数上限，默认 3000；超长输入按空行分段处理
 *   --out      输出文件；省略则打印到 stdout
 *   --think    打开思考模式（更慢，但复杂任务更稳）
 *
 * 环境变量：
 *   OLLAMA_BASE  默认 http://127.0.0.1:11434
 */

import { readFileSync, writeFileSync } from 'node:fs'

const BASE = process.env.OLLAMA_BASE ?? 'http://127.0.0.1:11434'

function parseArgs(argv) {
  const args = { model: 'qwen3:4b', chunk: 3000, think: false }
  for (let i = 0; i < argv.length; i += 1) {
    const key = argv[i]
    if (key === '--think') { args.think = true; continue }
    if (!key.startsWith('--')) continue
    const name = key.slice(2)
    const value = argv[i + 1]
    if (value === undefined || value.startsWith('--')) {
      console.error(`参数 ${key} 缺少值`)
      process.exit(2)
    }
    args[name] = value
    i += 1
  }
  return args
}

const args = parseArgs(process.argv.slice(2))

if (!args.task) {
  console.error('缺少 --task。用法：local-text.mjs --task "要模型做什么" [--file 输入.txt] [--out 结果.txt]')
  process.exit(2)
}

async function readStdin() {
  const chunks = []
  for await (const chunk of process.stdin) chunks.push(chunk)
  return Buffer.concat(chunks).toString('utf8')
}

let input = ''
if (args.file) {
  try {
    input = readFileSync(args.file, 'utf8')
  } catch (error) {
    console.error(`读不到输入文件：${error.message}`)
    process.exit(2)
  }
} else {
  input = await readStdin()
}

if (input.trim() === '') {
  console.error('输入为空，没有可处理的内容')
  process.exit(2)
}

const limit = Math.max(500, Number(args.chunk) || 3000)

/** 按空行分段，尽量把每块控制在 limit 字符以内。 */
function chunk(text) {
  const blocks = text.split(/\n{2,}/)
  const out = []
  let current = ''
  for (const block of blocks) {
    if (current === '') {
      current = block
    } else if ((current.length + block.length + 2) <= limit) {
      current += '\n\n' + block
    } else {
      out.push(current)
      current = block
    }
    // 单块本身就超长：按字符硬切
    while (current.length > limit) {
      out.push(current.slice(0, limit))
      current = current.slice(limit)
    }
  }
  if (current !== '') out.push(current)
  return out
}

async function ask(piece, index, total) {
  const prompt = total > 1
    ? `下面是第 ${index + 1}/${total} 段待处理内容。\n处理要求：${args.task}\n\n--- 内容开始 ---\n${piece}\n--- 内容结束 ---\n\n只输出处理结果，不要解释你的做法，不要加"以下是结果"这类开场白。`
    : `处理要求：${args.task}\n\n--- 内容开始 ---\n${piece}\n--- 内容结束 ---\n\n只输出处理结果，不要解释你的做法，不要加"以下是结果"这类开场白。`

  const body = {
    model: args.model,
    messages: [{ role: 'user', content: prompt }],
    stream: false,
    think: args.think === true,
  }

  let response
  try {
    const res = await fetch(`${BASE}/api/chat`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body),
    })
    if (!res.ok) {
      throw new Error(`HTTP ${res.status} ${await res.text()}`)
    }
    response = await res.json()
  } catch (error) {
    console.error(`调用本地模型失败：${error.message}`)
    console.error(`先确认 Ollama 在跑：curl ${BASE}/api/version`)
    process.exit(1)
  }

  if (response.error) {
    console.error(`模型返回错误：${response.error}`)
    process.exit(1)
  }
  return (response.message?.content ?? '').trim()
}

const pieces = chunk(input)
const results = []
for (let i = 0; i < pieces.length; i += 1) {
  if (pieces.length > 1) console.error(`[${i + 1}/${pieces.length}] 处理中...`)
  results.push(await ask(pieces[i], i, pieces.length))
}

const output = results.join('\n\n')

if (args.out) {
  writeFileSync(args.out, output, 'utf8')
  console.error(`已写入 ${args.out}（${output.length} 字，分 ${pieces.length} 段）`)
} else {
  // 有些宿主会提前关闭子进程的 stdout 管道，别让它变成崩栈。
  process.stdout.on('error', () => {})
  try {
    process.stdout.write(output + '\n')
  } catch {
    console.error('stdout 不可写；请改用 --out <文件> 接收结果。')
    process.exit(1)
  }
}
