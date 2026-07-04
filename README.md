# Kanji-Flashcard
 an AI Agent designed to assist 2nd-grade elementary school teachers by creating Kanji Flashcards for daily   lessons.
 ### 📂 Codebase Files

  The following files have been created inside the project workspace:

  1. index.html: Semantic layout, settings panel, grid view, presentation slide view, interactive tracing canvas
  modal, and help guides.
  2. style.css: Responsive dashboard styles, 3D card flipping transition effects, textbook layout (Noto Serif
  JP), handwriting canvas grids (十字リーダー), and print media queries.
  3. kanji-db.js: Local database containing the pre-baked cards for 遠, 弱, and 紙 (plus 強, 風, and 星 for
  additional samples), defining the kanji-db.js object.
  4. app.js: App state, event listeners, drawing pad canvas logic, Text-to-Speech (TTS), and Gemini API fetch
  integration.
  5. package.json: Scripts configured for local Vite development server if needed.
  ──────
  ### 🎨 Key Application Highlights

  • 3D Flippable Cards: Cards spin on click to toggle between the front (large textbook Kanji, Kunyomi/Onyomi badges)
  and back (stroke order tips, common mistakes trap warnings, and example sentences).
  • Text-to-Speech (TTS): Built-in speech synthesis (app.js) playing Japanese audio configured with a slow,
  friendly pace ( 0.85  speed,  1.1  pitch) suitable for 2nd-grade classrooms.
  • Interactive Tracing Pad: Open canvas modal showing a faint background character outline and traditional quad-grid
  dividers where kids can trace using red/blue/black ink.
  • Smart Print Layout: Media CSS formatted specifically for printing, displaying front and back of cards side-by-
  side on A4/Letter papers for easy cutting, folding, and physical classroom use.
  • Dynamic Gemini API Mode: Input your Gemini API key (saved securely in local browser storage) and choose a model
  to generate visual cards for any Kanji in real-time, utilizing the exact app.js from your requirements.
  • Output Parsing: Robust client-side parser (app.js) that translates raw AI text output into structured
  visual cards, allowing live edits and re-parsing.
  ──────
  ### 🚀 How to Run the App

  Since the application has no build step requirements, you can run it instantly using either method:

  1. Open Directly: Simply double-click the index.html file in your File Explorer to run it directly from your
  file system.
  2. Local Python Server: Open a terminal in the project folder and run:
    python -m http.server 8000
    Then visit http://localhost:8000 in your web browser.
