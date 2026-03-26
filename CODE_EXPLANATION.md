# PodNova Code Explanation (Beginner Friendly)

## 1) Big Picture

PodNova is a full-stack app that turns a topic into a short AI podcast.

Flow:
1. Frontend sends topic to backend.
2. Backend creates a background job.
3. AI agents generate structured dialogue.
4. TTS converts dialogue into MP3 audio.
5. Frontend polls status and shows final result.

---

## 2) Frontend (`frontend/src/App.jsx`)

### A) Imports and setup
- Uses React hooks: `useState`, `useEffect`, `useMemo`
- Uses Framer Motion for smooth animations (`motion`, `AnimatePresence`)
- Reads backend URL from `VITE_API_BASE_URL`, fallback is `http://127.0.0.1:8000`

### B) State variables
- `topic`: user input text
- `jobId`: unique id returned by backend
- `status`: `idle`, `queued`, `processing`, `completed`, `failed`
- `error`: error message shown in UI
- `result`: contains `dialogue` and `audio_url`
- `podcasts`: list from `/podcasts`
- `isSubmitting`: disables button while request starts
- `factIndex`: rotates AI facts while loading

### C) Initial data load
- On first render, app calls `/podcasts`
- If successful, fills "Recent Podcasts" section

### D) Generate button logic
When user submits:
1. Validate topic is not empty.
2. Set UI to loading state (`queued`).
3. Call `POST /generate` with JSON body:
   `{ "topic": "<user_topic>" }`
4. Store returned `job_id`.

### E) Polling logic
- Once `job_id` exists, frontend checks `/status/{job_id}` every 2.5 seconds.
- When status becomes `completed` or `failed`, polling stops.
- It then calls `/result/{job_id}`:
  - On success: shows audio player + dialogue list
  - On failure: shows backend error message

### F) Loading UX
- While `queued` or `processing`:
  - Job ID is hidden
  - "Did you know?" AI facts rotate every 3.5 seconds
  - Processing card is animated

### G) UI sections
- Hero card: app title, input, status
- Latest Result card: generated audio + dialogue turns
- Recent Podcasts card: previously generated podcast audio files

---

## 3) Backend API (`main.py`)

### A) App setup
- Uses FastAPI
- Enables CORS for Vite frontend (`localhost:5173`)
- Serves `audio/` folder with `app.mount("/audio", ...)`
- Keeps an in-memory `jobs` dictionary

### B) Endpoints

#### `POST /generate`
- Creates new `job_id` (UUID hex)
- Stores job as `queued`
- Starts async background task `process_job(...)`
- Returns `{ "job_id": "<id>" }`

#### `GET /status/{job_id}`
- Returns current job state from memory store

#### `GET /result/{job_id}`
- If completed: returns `{ dialogue, audio_url }`
- If failed: returns error details
- If still running: returns "not completed yet"

#### `GET /podcasts`
- Reads all `.mp3` files from `audio/`
- Returns metadata + audio URLs for frontend listing

### C) Background job function (`process_job`)
Steps:
1. Mark job as `processing`
2. Run AI workflow in a thread:
   `create_crew(topic)`
3. Parse JSON dialogue from model output
4. Run audio generation in thread:
   `generate_audio_sync(dialogue)`
5. Build `audio_url` and store final result
6. On exception, mark as `failed` with error string

---

## 4) Multi-Agent Logic (`agents.py`)

`create_crew(topic)` defines 3 agents and 3 tasks:

1. **Planner Agent**
   - Creates exactly 3 debate beats/subtopics

2. **Scriptwriter Agent**
   - Writes natural A/B conversation
   - Enforces strict style and line limits

3. **Formatter Agent**
   - Audits script
   - Removes repeats
   - Ensures strict alternating speakers
   - Returns parseable JSON only

Crew execution:
- `Crew(agents=[...], tasks=[...])`
- `crew.kickoff()` returns final formatted output

---

## 5) Text-to-Speech Pipeline (`tts_service.py`)

### A) `generate_audio(dialogue)` (async)
1. Create `audio/` directory if missing
2. Create intro speech ("Welcome to PodNova...")
3. For each dialogue line:
   - Speaker A uses `VOICE_A`
   - Speaker B uses `VOICE_B`
4. Create outro speech
5. Concatenate all temp MP3 files into one final MP3
6. Delete temporary files in `finally`

### B) `generate_audio_sync(dialogue)`
- Wrapper for calling async function from sync contexts
- Uses `asyncio.run(...)`
- Handles "event loop already running" fallback

---

## 6) Why this architecture works well

- **Responsive API**: long tasks run in background
- **Structured quality**: planner + writer + formatter split responsibilities
- **Simple frontend integration**: polling model is easy to implement
- **Media output ready**: generated MP3 is directly streamable

---

## 7) Practical Debug Tips

If generation fails:
1. Check `OPENROUTER_API_KEY` in container env
2. Check backend logs:
   `docker logs --tail 120 agentcast-ai-master-api-1`
3. Call `/result/{job_id}` to read exact error
4. Verify backend is reachable at `http://127.0.0.1:8000/docs`

---

## 8) Beginner Summary

PodNova takes one topic and automates:
- planning
- script writing
- JSON formatting
- voice synthesis
- audio delivery

All through a clean API + modern React interface.
