#!/usr/bin/env node
/**
 * 自测 —— 不需要 Ollama 在跑。
 *
 * 验证：
 *   1. 缺 --task 时退出码 2 且提示用法
 *   2. 空输入时退出码 2
 *   3. 输入文件不存在时退出码 2
 *   4. 模型连不上时退出码 1、报错可读（不是崩栈）
 *
 * 用法: node selftest.mjs
 */
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'

const HERE = dirname(fileURLToPath(import.meta.url))
const CLI = join(HERE, 'scripts', 'local-text.mjs')

let failures = 0

function check(name, fn) {
  try {
    fn()
    console.log(`  PASS  ${name}`)
  } catch (error) {
    failures += 1
    console.log(`  FAIL  ${name}`)
    console.log(`        ${error.message}`)
  }
}

function require(cond, msg) {
  if (!cond) throw new Error(msg)
}

function run(args, { input = '', env = {} } = {}) {
  return spawnSync(process.execPath, [CLI, ...args], {
    input,
    encoding: 'utf8',
    env: { ...process.env, ...env },
    timeout: 30000,
  })
}

check('缺 --task 时报用法并以 2 退出', () => {
  const r = run([])
  require(r.status === 2, `exit=${r.status}`)
  require(/--task/.test(r.stderr), 'stderr 未提示 --task')
})

check('空输入以 2 退出', () => {
  const r = run(['--task', '统一格式'], { input: '   \n\n ' })
  require(r.status === 2, `exit=${r.status}`)
  require(/输入为空/.test(r.stderr), 'stderr 未提示输入为空')
})

check('输入文件不存在以 2 退出', () => {
  const r = run(['--task', '统一格式', '--file', join(HERE, '__no_such_file__.txt')])
  require(r.status === 2, `exit=${r.status}`)
  require(/读不到输入文件/.test(r.stderr), 'stderr 未提示读不到文件')
})

check('模型连不上时以 1 退出且报错可读', () => {
  const r = run(['--task', '统一格式'], {
    input: '第一段内容。\n\n第二段内容。',
    env: { OLLAMA_BASE: 'http://127.0.0.1:1' },
  })
  require(r.status === 1, `exit=${r.status}（期望 1）`)
  require(/调用本地模型失败/.test(r.stderr), 'stderr 未给出连接失败提示')
})

console.log()
if (failures > 0) {
  console.log(`FAILED ${failures} check(s)`)
  process.exit(1)
}
console.log('all checks passed')
