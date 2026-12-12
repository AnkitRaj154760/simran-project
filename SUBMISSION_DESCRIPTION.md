# Project Feature Description — AI-Powered Data Analytics Advisor

**Course:** Entrepreneurship and Innovation (Marks Improvement Exercise – II)  
**Project Title:** AI-Powered Data Analytics Advisor  
**Platform / API:** Google AI Studio & Gemini API (`@google/genai` SDK)

---

## Overview
The **AI-Powered Data Analytics Advisor** is an interactive, full-stack web application that examines any uploaded CSV or Excel dataset, performs deep automated statistical and data-quality profiling across all columns, and dynamically leverages the **Google Gemini API** to recommend analytical objectives, optimal machine learning algorithms, statistical techniques, and business strategies tailored specifically to the uploaded data.

## Core Implemented Features

1. **CSV & Excel Dataset Upload (Multi-Sheet Support)**
   - Supports `.csv`, `.tsv`, `.xlsx`, `.xls`, and `.xlsm` files via drag-and-drop or file picker.
   - Automatically detects CSV delimiters, handles BOM/encoding quirks, normalizes duplicate or blank headers, and allows switching between worksheets in multi-sheet Excel workbooks.

2. **Automatic Schema & Structural Profiling**
   - Reads **all columns** without truncation and classifies each into semantic types: *Continuous Numeric*, *Discrete Numeric*, *Categorical*, *Boolean*, *Date/Time*, *Free Text*, *Identifier/ID*, *Constant*, or *Empty*.
   - Computes row/column counts, missingness rates, uniqueness ratios, summary statistics (mean, median, quartiles, standard deviation, skewness, IQR outliers, inline distribution histograms), categorical frequency distributions and entropy, temporal range/granularity, exact duplicate rows, pairwise numeric correlations, and an overall **Data Health Score (0–100, Grade A–F)**.

3. **Data Quality Audit & Preprocessing Roadmap**
   - Automatically identifies blank and sentinel missing values (`N/A`, `null`, `-`, `?`), zero-variance columns, identifier/memorization risks, mixed data types, currency/percentage strings (`$`, `%`), whitespace/casing collisions, skewness, extreme outliers, high cardinality, multicollinearity (`|r| ≥ 0.85`), and class imbalance.
   - Produces an ordered, column-specific preprocessing roadmap grounded in the observed issues.

4. **Dynamic Gemini API Integration (Unconstrained Algorithm Recommendations)**
   - Transmits the full structural and statistical profile via structured JSON generation (`@google/genai`) to Gemini so recommendations change dynamically for every unseen dataset.
   - Proposes multiple prioritized **Analytical Objectives**, identifying candidate **target variables**, **relevant input features**, **excluded/leakage columns**, and appropriate **evaluation metrics**.
   - Recommends and **ranks** suitable ML algorithms **without restricting suggestions to a predefined list** (spanning gradient boosting, linear/regularized models, deep tabular architectures, survival models, time-series models, clustering, anomaly detection, and statistical methods as warranted), highlighting and justifying the **#1 best-suited algorithm** for each objective.

5. **Statistical Techniques, Business Applications, Limitations & Interactive Follow-Up**
   - Suggests hypothesis tests and diagnostic techniques tied to exact column names.
   - Explains **business applications**, **measurable expected outcomes/KPIs**, and **dataset-specific limitations/risks** (sample size, missingness bias, causality, fairness, leakage).
   - Provides a **Gemini Inspector** view (verifying model, latency, token usage, dynamic prompt, and JSON output), an interactive **Ask AI Advisor** chat, and **Markdown / JSON / Print PDF** report export.
