# GZP · نموذج ذكاء عربي مجاني

**Chat interface for GZP-LLM** — a bilingual (Arabic + English) sovereign AI running on infrastructure built by Engineer Abdalrahman (عبدالرحمن) in Egypt 🇪🇬.

**🚀 Live demo:** https://61465.github.io/GZP-LLM/

---

## Features

- ⚡ **Streaming responses** with SSE
- 🧠 **Persistent memory** — 73,000+ documents indexed
- 🔧 **108 specialized AI agents** callable as tools
- 🎭 **Personality coherence tracking** — real-time drift detection
- 🕶️ **Local chat history** — stored on your device, private
- 🎤 **Voice input** — Arabic + English (Web Speech API)
- 📱 **Mobile-first responsive** design
- 🌐 **Bilingual** — Arabic default, English toggle

## What makes GZP different

| Feature | ChatGPT | Claude | Gemini | **GZP** |
|---------|:-------:|:------:|:------:|:-------:|
| Arabic-native | ⚠️ | ⚠️ | ⚠️ | ✅ |
| Free tier | ✅ | ✅ | ✅ | ✅ |
| Live thinking trace | ❌ | ❌ | ❌ | ✅ |
| RAG panel visibility | ❌ | ❌ | ❌ | ✅ |
| Coherence badge | ❌ | ❌ | ❌ | ✅ |
| Community rooms | ❌ | ❌ | ❌ | ✅ |
| Nightly self-improvement | ❌ | ❌ | ❌ | ✅ |
| Sovereign (on-prem option) | ❌ | ❌ | ❌ | ✅ |

## Architecture

```
🌍 You → github.io/GZP-LLM (this UI, static)
         ↓
🔒 Cloudflare Tunnel (encrypted)
         ↓
🏠 GZP backend (Docker on our server)
   ├─ ChromaDB (memory)
   ├─ gzp_v1 (our own model)
   └─ NEXUS agents (108 specialists)
```

## Model tiers

- **GZP-Lite** (public, free) — Qwen 2.5-1.5B fine-tuned on our data, trained weekly on community conversations
- **GZP-Ultra** (premium) — Qwen 2.5-3B with persona injection + DPO alignment + memory + tools
- **Cascade** — routes across 16 free-tier providers with automatic quarantine + backoff

## Privacy

- Your chat history lives in **your browser's localStorage** only
- Your messages are stored on our server (helps improve GZP-Lite via community co-training)
- We do NOT sell data, we do NOT show ads, we do NOT track users
- Clear all history anytime from Settings

## Contribute

- Report bugs: [GitHub Issues](https://github.com/61465/GZP-LLM/issues)
- Suggest features: same place
- PRs welcome for UI improvements

## Contact

- Engineer Abdalrahman — [abdarahman10555@gmail.com](mailto:abdarahman10555@gmail.com)

## License

MIT — see [LICENSE](LICENSE)

---

Built with ❤️ in Egypt · صُنع بحب في مصر
