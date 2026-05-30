This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

### Play on phones or tablets (same Wi-Fi)

`npm run dev` listens on all interfaces (`0.0.0.0`). On another device, open `http://<your-mac-lan-ip>:3000` (for example `http://192.168.50.96:3000`). If your Mac’s IP changes, add it to `allowedDevOrigins` in `next.config.ts` (private subnets are already covered). Restart the dev server after editing that file. If the page never loads, allow incoming connections for Node in **System Settings → Network → Firewall**.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.

## Running with a local Ollama instance

This app expects a local Ollama model to be reachable for the Dungeon Master API. By default the server calls `http://localhost:11434/api/generate`.

If your Ollama instance is on a different host or IP (for example `192.168.1.10`), set the environment variable `OLLAMA_BASE_URL` when running the Next.js server. Example:

```bash
export OLLAMA_BASE_URL="http://192.168.1.10:11434"
npm run dev
```

You can also set `OLLAMA_MODEL` to change the default model used by the app.

### Tuning Ollama for family play (optional)

The API routes send `keep_alive: 30m` by default so `qwen3:8b` stays loaded between turns. Override with env vars when starting Next.js:

| Variable | Default | Purpose |
|----------|---------|---------|
| `OLLAMA_KEEP_ALIVE` | `30m` | Keep model in memory (`0` to disable) |
| `OLLAMA_NUM_CTX` | (Ollama default) | Context window; `4096` is a good starting point on 18 GB Macs |
| `OLLAMA_NUM_PREDICT` | (model default) | Max tokens per reply; try `768`–`1024` for DM JSON |
| `OLLAMA_NO_THINK` | off | Set to `1` for Qwen3 to append `/no_think` (faster turns) |
| `OLLAMA_REQUEST_TIMEOUT_MS` | `300000` | Abort hung generations after 5 minutes |

Example for an M3 Pro with 18 GB RAM:

```bash
export OLLAMA_NO_THINK=1
export OLLAMA_NUM_CTX=4096
export OLLAMA_NUM_PREDICT=1024
export OLLAMA_KEEP_ALIVE=2h
npm run dev
```

On the Ollama side (macOS app or `launchctl`), consider `OLLAMA_MAX_LOADED_MODELS=1` so a large unused model (for example `qwen3.6:latest`) is not kept in RAM alongside the game model. Avoid loading models larger than your free memory during play.

If you want saved campaigns and characters to persist in a specific directory, set `DATA_DIR` before starting the server. By default data is saved to the project's `data/` directory.
```bash
export DATA_DIR="$HOME/family-dnd-data"
npm run dev
```
