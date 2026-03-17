# YouTube Shorts Generator

Paste a news article (or a URL) and get a ready-to-upload vertical MP4 in under a minute.

The app runs a fully automated 5-step pipeline:

```
Article text / URL
        ↓
  1. Extract article text   (cheerio web scraping)
        ↓
  2. Generate script        (Claude Sonnet 4.6)
        ↓
  3. Convert to speech      (Google Cloud TTS — Neural2-D)
        ↓
  4. Fetch stock footage    (Pexels portrait video search)
        ↓
  5. Assemble 9:16 MP4      (FFmpeg: scale → crop → overlay audio)
        ↓
     Download video
```

Every generated video is saved to a local SQLite database (`data/videos.db`) with its script, keywords, and status.

---

## Tech stack

| Layer | Technology |
|---|---|
| Framework | Next.js 16 (App Router, Turbopack) |
| Language | TypeScript |
| Styling | Tailwind CSS v4 |
| AI script | Anthropic Claude Sonnet 4.6 |
| Text-to-speech | Google Cloud TTS (Neural2-D voice) |
| Stock footage | Pexels Videos API |
| Video assembly | FFmpeg via fluent-ffmpeg |
| Database | SQLite via better-sqlite3 |

---

## Setup

### 1. Prerequisites

- Node.js 18+
- FFmpeg installed locally

```bash
brew install ffmpeg   # macOS
```

### 2. Install dependencies

```bash
npm install
```

### 3. API keys

Create `.env.local` in the project root:

```env
ANTHROPIC_API_KEY=        # console.anthropic.com — pay-per-use
GOOGLE_TTS_API_KEY=       # console.cloud.google.com — 1M chars/month free
PEXELS_API_KEY=           # pexels.com/api — free
FFMPEG_PATH=/opt/homebrew/bin/ffmpeg
FFPROBE_PATH=/opt/homebrew/bin/ffprobe
```

**Getting each key:**

- **Anthropic** — Sign up at console.anthropic.com, add a credit card, create an API key. Fractions of a cent per video.
- **Google Cloud TTS** — Create a project in console.cloud.google.com, enable the "Cloud Text-to-Speech API", then go to APIs & Services → Credentials → Create API Key. Free tier: 1 million characters/month.
- **Pexels** — Sign up at pexels.com, go to pexels.com/api, request an API key. Completely free.

### 4. Run

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

---

## Project structure

```
src/
├── app/
│   ├── api/
│   │   ├── extract/          # Step 1 — scrape article text from URL
│   │   ├── generate-script/  # Step 2 — Claude generates script + saves to DB
│   │   ├── generate-audio/   # Step 3 — Google TTS produces MP3
│   │   ├── fetch-footage/    # Step 4 — download Pexels clips to /tmp
│   │   ├── assemble-video/   # Step 5 — async FFmpeg job, updates DB when done
│   │   └── job-status/       # Polling endpoint for assembly progress
│   ├── page.tsx              # Main UI — orchestrates pipeline, polls for status
│   ├── layout.tsx
│   └── globals.css
├── components/
│   ├── InputForm.tsx         # Article text / URL tabs
│   ├── PipelineProgress.tsx  # Step-by-step progress indicator
│   ├── ScriptDisplay.tsx     # Shows generated script (hook / key facts / CTA)
│   └── VideoOutput.tsx       # Video player + download button
├── lib/
│   ├── extractArticle.ts     # axios + cheerio scraping
│   ├── generateScript.ts     # Claude API call + JSON parsing
│   ├── generateAudio.ts      # Google Cloud TTS SDK call
│   ├── fetchFootage.ts       # Pexels search + clip download
│   ├── assembleVideo.ts      # Two-pass FFmpeg pipeline
│   ├── jobStore.ts           # In-memory Map for async job state
│   ├── cleanup.ts            # Deletes temp files 10 min after completion
│   └── db.ts                 # SQLite — video history CRUD
└── types/
    └── pipeline.ts           # Shared TypeScript interfaces

data/
└── videos.db                 # SQLite database (auto-created on first run)

public/
└── tmp/                      # Assembled MP4s served from here (auto-deleted after 10 min)
```

---

## How the pipeline works

### Step 1 — Extract article
`extractArticle.ts` fetches the URL and uses cheerio to pull body text from common article selectors (`article`, `main`, `.article-body`, etc.), strips nav/footer/ads, and trims to ~3,000 characters for the Claude prompt.

> **Note:** Paywalled or JavaScript-rendered pages (NYT, WSJ) won't extract cleanly. Paste the article text directly in those cases.

### Step 2 — Generate script
Claude Sonnet 4.6 is prompted to return structured JSON with a `script` (HOOK / KEY FACTS / CTA format) and a list of `keywords` suitable for searching stock footage. The script is written to be natural spoken narration under 60 seconds. The script and metadata are immediately saved to SQLite with `status: processing`.

### Step 3 — Generate audio
The script labels (HOOK:, KEY FACTS:, CTA:) are stripped before sending to Google TTS. The audio is saved as MP3 to the system temp directory.

### Step 4 — Fetch footage
Pexels is searched for each keyword with `orientation=portrait`. The best HD MP4 file for each result is downloaded to temp storage until enough footage covers the audio duration plus a 2-second buffer.

### Step 5 — Assemble video
FFmpeg runs in two passes:
1. **Pass 1** — Concatenates all clips using an ffconcat file, scales to fill 1080×1920 (`force_original_aspect_ratio=increase`), center-crops to exactly 9:16, encodes with libx264.
2. **Pass 2** — Overlays the MP3 audio track onto the silent video, re-encodes audio as AAC, trims to the exact audio length.

Assembly runs asynchronously. The frontend polls `/api/job-status` every 2 seconds until done. On completion, the SQLite record is updated to `status: done` with the `video_url`.

### Cleanup
Ten minutes after a video is assembled, all temporary files are deleted: the MP3, all downloaded Pexels clips, and the final MP4 in `public/tmp/`. The database record is kept permanently.

---

## Database schema

Table: `videos` in `data/videos.db`

| Column | Type | Description |
|---|---|---|
| id | TEXT | Job UUID (primary key) |
| script | TEXT | Full narration script |
| hook | TEXT | Opening sentence |
| key_facts | TEXT | Body of the script |
| cta | TEXT | Call to action |
| keywords | TEXT | JSON array of footage search terms |
| video_url | TEXT | Served path e.g. `/tmp/<id>.mp4` |
| status | TEXT | `processing` / `done` / `error` |
| created_at | INTEGER | Unix timestamp (ms) |

---

## Planned improvements

- **Automated ingestion** — Monitor RSS/webhook feeds from news publishers (NYT, Reuters, AP) and auto-trigger the pipeline the moment a new article is published, to publish YouTube Shorts before competitors.
- **Better web scraping** — Use a headless browser (Playwright) or a dedicated extraction service to handle paywalled and JS-rendered news sites.
- **YouTube upload** — Directly upload the finished MP4 to YouTube via the Data API v3.
- **Video history UI** — Browse, replay, and re-download all previously generated videos from the SQLite database.
