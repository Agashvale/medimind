# MediMind Digital Twin

Full-stack AI healthcare application using React + Vite and FastAPI.

## Setup

1. **Install Python dependencies:**
   ```bash
   pip install -r requirements.txt
   ```

2. **Environment Configuration:**
   Copy `.env.example` to `.env` and add your Groq API key:
   ```bash
   cp .env.example .env
   ```

3. **Install Frontend dependencies:**
   ```bash
   cd frontend
   npm install
   ```

4. **Start the Backend:**
   ```bash
   uvicorn api:app --reload --port 8000
   ```

5. **Start the Frontend:**
   ```bash
   cd frontend
   npm run dev
   ```

6. **Open the application:**
   [http://localhost:5173](http://localhost:5173)

## Features

- **Digital Twin:** Unified health intelligence and predictive insights.
- **MindCheck:** AI-assisted mental wellness chat with Dr. Maya.
- **MedSafe:** Clinical drug interaction analysis (supports Korean).
- **NoteEase:** Clinical note translation for clinicians and patients.
- **Privacy Center:** Full transparency and control over your data.
