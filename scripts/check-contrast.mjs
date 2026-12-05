#!/usr/bin/env node
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const tokensPath = resolve("src/styles/tokens.css");
const source = readFileSync(tokensPath, "utf8");

function extractBlock(startPattern) {
  const start = source.indexOf(startPattern);
  if (start === -1) throw new Error(`Missing token block: ${startPattern}`);
  const open = source.indexOf("{", start);
  const close = source.indexOf("}", open);
  if (open === -1 || close === -1) throw new Error(`Malformed token block: ${startPattern}`);
  return source.slice(open + 1, close);
}

function parseHexTokens(block) {
  const tokens = new Map();
  for (const match of block.matchAll(/--([a-z0-9-]+):\s*(#[0-9a-fA-F]{6})\s*;/g)) {
    tokens.set(match[1], match[2].toLowerCase());
  }
  return tokens;
}

function channel(value) {
  const v = value / 255;
  return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
}

function luminance(hex) {
  const [r, g, b] = hex
    .slice(1)
    .match(/../g)
    .map((pair) => parseInt(pair, 16));
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
}

function ratio(a, b) {
  const l1 = luminance(a);
  const l2 = luminance(b);
  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
}

const themes = {
  paper: parseHexTokens(extractBlock(":root")),
  graphite: parseHexTokens(extractBlock('[data-theme="graphite"]')),
};

const pairs = [
  ["text-primary", "canvas", 4.5],
  ["text-secondary", "canvas", 4.5],
  ["text-tertiary", "surface", 4.5],
  ["text-tertiary", "canvas", 4.5],
  ["accent", "canvas", 4.5],
  ["accent", "accent-soft", 4.5],
  ["accent-contrast", "accent", 4.5],
  ["danger", "canvas", 4.5],
  ["success", "canvas", 4.5],
  ["success", "surface", 4.5],
  ["warning", "canvas", 4.5],
  ["warning", "surface", 4.5],
  ["text-primary", "code-bg", 4.5],
];

let failures = 0;
for (const [themeName, tokens] of Object.entries(themes)) {
  for (const [fg, bg, minimum] of pairs) {
    const fgValue = tokens.get(fg);
    const bgValue = tokens.get(bg);
    if (!fgValue || !bgValue) {
      console.error(`${themeName}: missing token ${!fgValue ? fg : bg}`);
      failures += 1;
      continue;
    }
    const value = ratio(fgValue, bgValue);
    const status = value >= minimum ? "ok" : "FAIL";
    console.log(
      `${status.padEnd(4)} ${themeName.padEnd(8)} ${fg} on ${bg}: ${value.toFixed(2)}:1 (min ${minimum})`,
    );
    if (value < minimum) failures += 1;
  }
}

if (failures > 0) {
  console.error(`\n${failures} contrast check(s) failed.`);
  process.exit(1);
}

console.log("\nAll token contrast checks passed.");
