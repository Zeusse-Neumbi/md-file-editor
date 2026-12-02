import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const pkg = JSON.parse(readFileSync(join(root, "package.json"), "utf8"));
const tauri = JSON.parse(readFileSync(join(root, "src-tauri/tauri.conf.json"), "utf8"));
const cargo = readFileSync(join(root, "src-tauri/Cargo.toml"), "utf8");

const cargoVersion = cargo.match(/\[package\][\s\S]*?^version\s*=\s*"([^"]+)"/m)?.[1];

if (!cargoVersion) {
  console.error("Version check failed: could not read [package].version from Cargo.toml.");
  process.exit(1);
}

const versions = {
  "package.json": pkg.version,
  "tauri.conf.json": tauri.version,
  "Cargo.toml": cargoVersion,
};

const unique = new Set(Object.values(versions));
if (unique.size !== 1) {
  console.error("Version check failed: versions must match.");
  for (const [file, version] of Object.entries(versions)) {
    console.error(`  ${file}: ${version}`);
  }
  console.error("\nUpdate all version sources together before tagging a release.");
  process.exit(1);
}

console.log(`Version check OK (${pkg.version}).`);
