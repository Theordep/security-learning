// Inicia o Vitest com a letra do drive em maiúscula no Windows.
// Com um cwd como "c:\projeto" (comum no VS Code), o Vitest carrega duas cópias de si
// mesmo e falha com "failed to find the current suite" antes de rodar qualquer teste.
import { spawnSync } from "node:child_process";
import path from "node:path";

const cwd = process.cwd().replace(/^[a-z]:/, (d) => d.toUpperCase());
const bin = path.join(cwd, "node_modules", "vitest", "vitest.mjs");
const { status } = spawnSync(process.execPath, [bin, ...process.argv.slice(2)], { cwd, stdio: "inherit" });
process.exit(status ?? 1);
