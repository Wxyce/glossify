<div align="center">
    <img src="res/Icon.png" width="88">
    <h1 align="center">Glossify</h1>
    <div align="center"><h3>Modern language learning</h3><p>Learn languages through pronunciation and application.</p></div>
    <p>
        <a href="https://github.com/Wxyce/glossify/releases/latest"><img src="https://img.shields.io/github/v/release/Wxyce/glossify?style=flat&label=release&color=0ea5e9" alt="Latest release"></a>
        <img src="https://img.shields.io/badge/language-JavaScript-F7DF1E?style=flat&logo=javascript&logoColor=black" alt="JavaScript">
        <img src="https://img.shields.io/badge/platform-Windows-0078D6?style=flat&logo=windows&logoColor=white" alt="Windows">
    </p>
</div>

<picture>
<source media="(prefers-color-scheme: dark)" srcset="res/scenes/darkpractice.png">
<source media="(prefers-color-scheme: light)" srcset="res/scenes/lightpractice.png">
<img src="res/scenes/lightpractice.png">
</picture>

## Features

<table>
  <tbody>
    <tr>
      <td><strong>Flashcard practice</strong></td>
      <td>Flip cards and grade your answers as you review vocabulary.</td>
    </tr>
    <tr>
      <td><strong>Pronunciation practice</strong></td>
      <td>Speak and receive a pronunciation score when grading is available. (All local)</td>
    </tr>
    <tr>
      <td><strong>Spaced repetition</strong></td>
      <td>Review cards according to their study history and due dates.</td>
    </tr>
    <tr>
      <td><strong>Deck management</strong></td>
      <td>Organize vocabulary into decks and set study days and daily goals.</td>
    </tr>
    <tr>
      <td><strong>Sentence generation</strong></td>
      <td>Generate example sentences to practice vocabulary in context.</td>
    </tr>
    <tr>
      <td><strong>Scenario practice</strong></td>
      <td>Generate dialogues to explore vocabulary in conversational settings.</td>
    </tr>
    <tr>
      <td><strong>AI-assisted editing</strong></td>
      <td>Use a local Ollama model to help generate and edit flashcards.</td>
    </tr>
    <tr>
      <td><strong>Study statistics</strong></td>
      <td>View accuracy and question counts over time.</td>
    </tr>
    <tr>
      <td><strong>CSV import and export</strong></td>
      <td>Transfer deck vocabulary using CSV files.</td>
    </tr>
  </tbody>
</table>

## Screenshots

Here's a walk through of what Glossify can do:

### Decks

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="res/scenes/darkdecks.png">
  <img src="res/scenes/lightdecks.png" alt="Glossify deck library">
</picture>

### Card editing

<table>
    <thead>
        <tr>
            <th width="50%">Manual Editing</th>
            <th width="50%">AI-assisted Editing</th>
        </tr>
    </thead>
    <tbody>
        <tr>
            <td width="50%">
                <picture>
                    <source media="(prefers-color-scheme: dark)" srcset="res/scenes/darkcardediting.png">
                    <img src="res/scenes/lightcardediting.png" alt="Glossify card editor">
                </picture>
            </td>
            <td width="50%">
                <picture>
                    <source media="(prefers-color-scheme: dark)" srcset="res/scenes/darkcardeditingchat.png">
                    <img src="res/scenes/lightcardeditingchat.png" alt="Glossify card editing chat">
                </picture>
            </td>
        </tr>
    </tbody>
</table>

### Scenarios

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="res/scenes/darksenario.png">
  <img src="res/scenes/lightsenario.png" alt="Glossify scenario practice">
</picture>

### Study statistics

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="res/scenes/darkstats.png">
  <img src="res/scenes/lightstats.png" alt="Glossify study statistics">
</picture>

## Installation

1. Open the [latest release](https://github.com/Wxyce/glossify/releases/latest).
2. Download the Windows installer named `Glossify Setup <version>.exe`.
3. Run the installer.
4. Launch Glossify.

If a portable `Glossify <version>.exe` is attached to the release, you can run it without installing.

AI-assisted generation uses [Ollama](https://ollama.com/). To use those features:

- install and start Ollama.
- pull a model.
- select it in Glossify's AI settings.

## Developer setup

### Requirements

- Node.js and npm
- Windows for building the configured Windows installer
- Ollama and a local model for AI-assisted features

### Run locally

```bash
npm ci
npm start
```

### Build

```bash
npm run build
```

To package the Windows installer and portable application, run

```bash
npm run dist
```

Build artifacts are written to `release/`. For an unpacked application, use `npm run pack`.

### Main technologies

| Package          | Purpose                                    |
| ---------------- | ------------------------------------------ |
| Electron         | Desktop application runtime                |
| React            | User interface                             |
| Vite             | Development server and production bundling |
| Tailwind CSS     | Styling                                    |
| ShadCN           | UI Elements                                |
| better-sqlite3   | Local database                             |
| Ollama           | Local AI generation integration            |
| ONNX Runtime     | Pronunciation model inference              |
| Recharts         | Study statistics charts                    |
| electron-builder | Windows packaging                          |
