# AI-Powered Data Analytics Advisor

An AI-enabled web application built with **Google AI Studio**, the **Gemini API (`@google/genai`)**, React, TypeScript, and Node.js/Express that automatically profiles uploaded **CSV** and **Excel** datasets and dynamically recommends analytical objectives, target/input variables, unconstrained machine learning algorithms, statistical techniques, and business insights.

---

## Key Capabilities

1. **Multi-Format Dataset Ingestion (`.csv`, `.tsv`, `.xlsx`, `.xls`, `.xlsm`)**
   - Drag-and-drop upload with automatic delimiter detection, UTF-8/UTF-16 BOM handling, duplicate/blank header disambiguation, and **multi-sheet Excel workbook switching**.
   - Includes built-in sample datasets plus standalone `.csv` and `.xlsx` files in [`sample-datasets/`](./sample-datasets).

2. **Deep Automatic Data Profiling & Quality Audit**
   - Reads **all columns** and infers semantic data types (`numeric_continuous`, `numeric_discrete`, `categorical`, `boolean`, `datetime`, `text`, `identifier`, `constant`, `empty`).
   - Detects blank cells and sentinel missing strings (`N/A`, `null`, `None`, `-`, `?`, `NaN`).
   - Computes descriptive statistics (min, Q1, median, mean, Q3, max, std dev, skewness, IQR outliers, histograms, category frequencies, Shannon entropy, date span & granularity, duplicate rows, Pearson correlation pairs, and an overall **Data Health Score**).
   - Flags leakage/ID columns, constant columns, mixed data types, currency/percentage strings, inconsistent whitespace/letter casing, high cardinality, multicollinearity, and class imbalance.

3. **Dynamic Gemini API Advisory Engine (Unconstrained Algorithms)**
   - Uses `@google/genai` structured JSON outputs (`responseMimeType: "application/json"` + `responseJsonSchema`) grounded strictly in the uploaded dataset's computed profile.
   - Identifies **multiple analytical objectives**, candidate **target variables**, **relevant input variables**, and **excluded/leakage columns**.
   - Recommends and **ranks** the most suitable ML algorithms **without restricting choices to a predefined list**, with suitability scores, hyperparameters, preprocessing per algorithm, and explicit justification for the **#1 best-suited algorithm** per objective.
   - Suggests tailored **statistical & analytical techniques**, **business applications**, **expected KPIs/outcomes**, and **dataset-specific limitations & risks**.
   - Includes a **Gemini Inspector** tab showing live model latency, token usage, the exact dataset-grounded prompt sent, and the raw JSON output, plus an interactive **Ask AI Advisor** chat and Markdown/JSON/Print PDF export.

---

## Setup & Running Locally

### 1. Get a Gemini API Key from Google AI Studio
1. Visit [Google AI Studio](https://aistudio.google.com/apikey).
2. Create an API key.
3. Copy `.env.example` to `.env` and paste your key:
   ```bash
   cp .env.example .env
   ```
   ```env
   GEMINI_API_KEY=your_google_ai_studio_api_key_here
   GEMINI_MODEL=gemini-4-hydrogen
   PORT=3001
   ```
   *(Alternatively, you can also enter your API key directly inside the web app's **API Settings** modal at runtime.)*

### 2. Install & Run
```bash
npm install
npm run dev
```
- Frontend Vite dev server: `http://localhost:5173`
- Backend Express API server: `http://localhost:3001`

### 3. Production Build & Start
```bash
npm run build
npm start
```

### 4. Run Tests & Typecheck
```bash
npm run typecheck
npm test
```

---

## Deploying to Get a Shareable Application Link

- **Render / Railway / Google Cloud Run**:
  - Set `GEMINI_API_KEY` in environment variables.
  - Build command: `npm install && npm run build`
  - Start command: `npm start` (or deploy using the included `Dockerfile`).
- **Vercel**:
  - Preconfigured via `vercel.json` and `/api/*.ts` serverless functions (`api/health.ts`, `api/models.ts`, `api/recommend.ts`, `api/chat.ts`).
  - Add `GEMINI_API_KEY` in Vercel Project Settings → Environment Variables and deploy!
