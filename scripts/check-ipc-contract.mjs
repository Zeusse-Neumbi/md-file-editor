import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const libRs = readFileSync(join(root, "src-tauri/src/lib.rs"), "utf8");
const ipcTs = readFileSync(join(root, "src/lib/ipc.ts"), "utf8");

const rustCommands = new Set(
  [...libRs.matchAll(/commands::[a-z_]+::([a-z0-9_]+)/g)].map((match) => match[1]),
);

const tsCommands = new Set(
  [...ipcTs.matchAll(/invoke(?:<[^>]*>)?\(\s*"([a-z0-9_]+)"/g)].map((match) => match[1]),
);

const missingInTs = [...rustCommands].filter((command) => !tsCommands.has(command)).sort();
const missingInRust = [...tsCommands].filter((command) => !rustCommands.has(command)).sort();

if (rustCommands.size === 0 || tsCommands.size === 0) {
  console.error("IPC contract check failed: could not find commands to compare.");
  process.exit(1);
}

if (missingInTs.length > 0 || missingInRust.length > 0) {
  console.error("IPC contract check failed.\n");
  if (missingInTs.length > 0) {
    console.error("Registered in Rust but missing from src/lib/ipc.ts:");
    for (const command of missingInTs) console.error(`  - ${command}`);
  }
  if (missingInRust.length > 0) {
    console.error("Wrapped in src/lib/ipc.ts but not registered in src-tauri/src/lib.rs:");
    for (const command of missingInRust) console.error(`  - ${command}`);
  }
  console.error("\nKeep the Rust registry and TypeScript IPC layer in sync.");
  process.exit(1);
}

console.log(`IPC contract OK (${rustCommands.size} commands).`);
