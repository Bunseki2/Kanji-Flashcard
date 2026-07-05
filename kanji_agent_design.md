# 📋 Kanji Flashcard Agent Design & System Documentation

This document describes the implementation of the **Kanji Flashcard Agent** system. The application has been fully built in your workspace and is ready for use.

---

## 🎨 Theme & Technology Stack

The application is built using a **vanilla tech stack** (HTML5, CSS3, and JavaScript ES6) ensuring 100% offline portability and local execution.
*   **Typography**: Loaded Google Fonts:
    *   `Zen Maru Gothic` for a friendly, clean, rounded Japanese UI layout suitable for primary school environments.
    *   `Noto Serif JP` (Mincho style) in a very bold weight for the main Kanji character display, ensuring accurate stroke structures for students.
    *   `Outfit` & `Quicksand` for clean, modern headings and control panels.
*   **Palette**:
    *   `Warm Coral (#E15B64)` as primary branding (energetic, friendly).
    *   `Sky Blue (#4B9CD3)` for Kunyomi indicators and secondary controls.
    *   `Deep Amber (#F39C12)` for warnings and traps.
    *   `Warm Off-White (#F9F8F6)` for page backing to reduce eye strain.

---

## 🏗️ Core Flashcard Components

Each flashcard features a 3D flippable card system:

```mermaid
graph TD
    A[Teacher Input: Kanji list] --> B[Generate Cards]
    B --> C[Grid View or Presentation Slide View]
    
    subgraph Card Front
        D[Large Textbook Kanji]
        E[Readings: Kunyomi & Onyomi]
        F[TTS Speech Playback]
    end
    
    subgraph Card Back
        G[Stroke Order Advice]
        H[⚠️ Close, But No! Trap]
        I[Usage Examples for 2nd Graders]
        J[Drawing Practice Modal]
    end

    C --> Card_Front
    C --> Card_Back
```

### 1. The Kanji (Front)
Displayed in a massive, clear `9rem` font. The styling forces traditional serif rendering, ensuring that stroke entries, bends, and exits are clear for young learners.

### 2. Readings (Front)
Separated cleanly with visual badges:
*   **くんよみ (Kunyomi)**: Blue badge with Hiragana text.
*   **おんよみ (Onyomi)**: Coral/Red badge with Katakana text.

### 3. Stroke Order Advice (Back)
Point-by-point advice detailing which strokes students tend to mess up (e.g. for `遠`, completing the internal `袁` before writing the road radical `辶`).

### 4. ⚠️ "Close, But No!" Trap (Back)
Alert-styled block highlighting visual traps like extra dots, line crossings, or radical confusions (e.g., warning that `弱` contains `ン` and not `ム` inside the bow radical).

### 5. Usage Examples (Back)
Two short sentences showing the Kanji in action, custom-tailored for 2nd-grade level vocabulary.

---

## ⚡ Key Web App Features

### 🔊 Text-To-Speech (TTS)
Includes native speech synthesis using the browser's Web Speech API. 
*   **Voice settings**: Auto-selects native Japanese speakers.
*   **Pacing**: Configured with a slower-than-average speech rate (`0.85`) and slightly elevated pitch (`1.1`) to sound like a friendly teacher reading to 7-year-olds.
*   **Granular control**: Teachers can play the full card reading or individual example sentences.

### ✍️ Interactive なぞり書き (Tracing Practice)
Clicking the "なぞり書き" (Trace) button opens an interactive modal canvas:
*   Displays a faint gray textbook Kanji character as a background guide.
*   Shows traditional Japanese "十字リーダー" (crosshair grid lines) to guide spatial centering.
*   Allows mouse or touch drawing in red, blue, or black ink.
*   Allows selection of pen sizes (fine, medium, bold) and a canvas reset function.

### 🖨️ Professional Print layout
Pressing the "印刷する" (Print) button formats the application for print.
*   Automatically hides sidebars, controls, buttons, and backdrops.
*   Expands cards, displaying the **front and back sides side-by-side** on paper.
*   Provides clear boundaries, allowing teachers to print, cut, fold, and laminate physical double-sided cards!

### 🤖 Gemini API Live Integration
Teachers can run this as a real-time agent:
1. Toggle the mode to **AI 生成 (Gemini API)** in the sidebar.
2. Paste a Gemini API Key (stored locally in `localStorage` for privacy).
3. Type any target Kanji (e.g. `書, 話, 校`).
4. The system sends the prompt, gets the response, parses the markdown content, and visualizes the card immediately.

## 🤖 Agent Architecture

The system utilizes a decoupled architecture separating UI views, local/network data layers, and the LLM Agent core:

```mermaid
graph TB
    subgraph Client UI (Browser)
        Input[Teacher Kanji Input]
        Dashboard[Grid & Carousel View]
        Canvas[Practice Drawing Canvas]
        TTS[Text-To-Speech Player]
    end

    subgraph Controller (app.js)
        State[App State Manager]
        PromptManager[Prompt Compiler]
        Parser[Regex Markdown Parser]
        TTSController[Web Speech Controller]
        CanvasHandler[Pointer Event Tracker]
    end

    subgraph Data & Agent Layers
        LocalDB[kanji-db.js: Static 2nd-Grade Database]
        LLM[Gemini API Endpoint]
    end

    Input --> PromptManager
    State --> Dashboard
    Canvas --> CanvasHandler
    TTS --> TTSController

    PromptManager -->|Compile System + User Prompt| LLM
    LLM -->|Raw Markdown Content| Parser
    Parser -->|Structured Card JSON| State

    PromptManager -->|If Offline Mode| LocalDB
    LocalDB -->|Lookup Card| State
```

### Architectural Modules
1. **App State Manager**: Acts as the single source of truth in `app.js` holding active card lists, slide status indexes, selected API models, and canvas configuration states.
2. **Prompt Compiler**: Packages the classroom guidelines (System Prompt) and the teacher's daily Kanji list (User Prompt) into the standard Gemini request structure.
3. **Regex Markdown Parser**: Parses raw, unstructured AI markdown responses. It dynamically splits by markdown separators (`---`) and uses targeted regular expressions to extract individual components (Kanji character, Readings, Stroke advice, Trap alerts, and Examples).
4. **Drawing Canvas Tracker**: Captures and projects absolute pointer and touch coordinates onto the canvas sheet coordinate system, supporting stylus pressure and canvas clean/reset controls.
5. **Web Speech Synthesis Controller**: Feeds readable Japanese strings to the Web Speech API (`SpeechSynthesis`), overriding speed/pitch settings to project clear, classroom-appropriate guidance.

---

## 📂 Code Layout

The project files have been created in your workspace:
*   [index.html](file:///C:/Users/aoida/agy2-projects/Kanji_project/index.html) - Semantic structure, layouts, modal windows.
*   [style.css](file:///C:/Users/aoida/agy2-projects/Kanji_project/style.css) - Responsive grid, 3D flip card animations, canvas guides, print styles.
*   [kanji-db.js](file:///C:/Users/aoida/agy2-projects/Kanji_project/kanji-db.js) - Pre-packaged 2nd-grade Kanji database for instant demonstration (`遠`, `弱`, `紙`, `強`, `風`, `星`).
*   [app.js](file:///C:/Users/aoida/agy2-projects/Kanji_project/app.js) - App logic: Gemini API calling, parsing, TTS playback, Canvas drawing.

---

## 🚀 How to Run the App

Since the app has no build dependencies, you can run it directly:

1.  **Direct Open**: Double-click [index.html](file:///C:/Users/aoida/agy2-projects/Kanji_project/index.html) in your file explorer or drag it into any modern web browser (Chrome, Edge, Safari, Firefox).
2.  **Simple Python Server**: If you want a local server, you can start one instantly:
    *   Open your terminal in the workspace directory.
    *   Run: `python -m http.server 8000`
    *   Open [http://localhost:8000](http://localhost:8000) in your browser.
