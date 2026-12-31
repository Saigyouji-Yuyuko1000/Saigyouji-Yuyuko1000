// Run with Node and the authenticated GitHub CLI. Each badge can refresh independently.
import {execFileSync} from 'node:child_process'
import {existsSync, mkdirSync, writeFileSync} from 'node:fs'

const output = new URL('../assets/stars/', import.meta.url)
mkdirSync(output, {recursive: true})
const projects = [
  // Repository, display name, label width in pixels
  ['Prism-Shadow/penguin-harness', 'PenguinHarness', 113],
  ['hiyouga/EasyR1', 'EasyR1', 65],
  ['Prism-Shadow/awesome-rsi', 'Awesome RSI', 101],
  ['Prism-Shadow/GDPevo', 'GDPevo', 69],
]
const compact = new Intl.NumberFormat('en', {notation: 'compact', maximumFractionDigits: 1})

function badge(label, left, count) {
  const value = compact.format(count).toLowerCase()
  const right = 10 + value.length * 7 - (value.includes('.') ? 3 : 0)
  const width = left + right
  const text = (x, length, s) =>
    `<text x="${x}" y="14" textLength="${length - 10}" lengthAdjust="spacingAndGlyphs">${s}</text>`
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="20" role="img">
  <title>${label} ★ ${value}</title>
  <defs>
    <clipPath id="edge"><rect width="${width}" height="20" rx="3"/></clipPath>
    <linearGradient id="shine" x2="0" y2="1">
      <stop stop-color="#fff" stop-opacity=".09"/>
      <stop offset="1" stop-opacity=".09"/>
    </linearGradient>
    <g id="words">
      ${text(left / 2 + 1, left, label + ' ★')}
      ${text(left + right / 2 - 1, right, value)}
    </g>
  </defs>
  <g clip-path="url(#edge)">
    <rect width="${width}" height="20" fill="#253e58"/>
    <rect x="${left}" width="${right}" height="20" fill="#23717b"/>
    <rect width="${width}" height="20" fill="url(#shine)"/>
  </g>
  <g font-family="Verdana, Geneva, DejaVu Sans, sans-serif" font-size="11" text-anchor="middle">
    <use href="#words" y="1" opacity=".45"/>
    <use href="#words" fill="#fff"/>
  </g>
</svg>\n`
}

for (const [repo, label, left] of projects) {
  const file = new URL(repo.split('/')[1].toLowerCase() + '.svg', output)
  let count
  try {
    const response = execFileSync('gh', ['api', 'repos/' + repo], {encoding: 'utf8', timeout: 20000})
    count = JSON.parse(response).stargazers_count
    if (!Number.isSafeInteger(count) || count < 0) throw Error('Invalid star count')
  } catch (error) {
    if (!existsSync(file)) throw error
    console.warn(`::warning::Keeping previous stars for ${repo} after failed lookup`)
    continue
  }
  writeFileSync(file, badge(label, left, count))
  console.log(repo, count)
}
