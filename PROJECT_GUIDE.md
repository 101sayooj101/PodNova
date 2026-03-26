# AgentCast Project Guide (Beginner Friendly)

## 1) What is this project?

AgentCast is a backend application that turns a topic into a short AI podcast episode.

You provide one topic, and the system:
- creates a debate-style script between two speakers,
- converts the script into voice audio,
- saves an MP3 file,
- returns a URL to play that audio.

In simple words: it works like a mini automated podcast studio.

## 2) The simple workflow

1. You send a topic to the API.
2. The app starts a background job and gives you a `job_id`.
3. The app generates script + audio in the background.
4. You check job status using the `job_id`.
5. When complete, you fetch result data and audio URL.

## 3) API endpoints you should know

- `POST /generate`  
  Starts podcast generation and returns `job_id`.

- `GET /status/{job_id}`  
  Tells you if the job is queued, processing, completed, or failed.

- `GET /result/{job_id}`  
  Gives the final dialogue + audio URL when completed.

- `GET /podcasts`  
  Lists generated podcast files in the audio folder.

## 4) Why are there 3 AI agents?

The app uses a multi-agent setup for better structure and output quality:

1. Planner Agent  
   Breaks the topic into 3 clear beats/subtopics.

2. Scriptwriter Agent  
   Writes a natural two-person conversation.

3. Formatter Agent  
   Cleans and enforces strict JSON output.

This is usually better than asking one AI call to do everything at once.

## 5) Audio generation (how text becomes podcast)

- The final dialogue JSON contains alternating Speaker A / Speaker B lines.
- The app uses `edge-tts` voices to synthesize each line.
- Intro, dialogue chunks, and outro are combined into one MP3.
- The MP3 is stored in the `audio/` folder and served via `/audio/...`.

## 6) Tech stack (quick view)

- FastAPI: API backend
- CrewAI: multi-agent orchestration
- LiteLLM + OpenRouter: model access/routing
- edge-tts: text-to-speech audio
- Docker: containerized run/deploy

## 7) What you need to run it

Required:
- Docker (recommended), or Python environment
- `OPENROUTER_API_KEY` environment variable

Without the API key, the server can start, but generation jobs fail at the LLM step.

## 8) How to run with Docker Compose

1. Set key:
   `export OPENROUTER_API_KEY="your_key_here"`

2. Start:
   `docker compose up -d --build`

3. Open docs:
   `http://127.0.0.1:8000/docs`

## 9) End-to-end example

Input:
```json
{ "topic": "How AI agents work" }
```

Process:
- Call `POST /generate`
- Poll `GET /status/{job_id}`
- Fetch `GET /result/{job_id}`

Output:
- Structured dialogue (JSON)
- `audio_url` for podcast playback

## 10) Beginner summary

AgentCast is a backend-only AI product that automates content planning, script writing, and voice generation to create podcast episodes from a single topic.
