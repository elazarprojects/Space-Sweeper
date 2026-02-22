<div align="center">
  <h1>🌌 Space Sweeper</h1>
  <p><strong>A visually stunning and blazing fast tool to clean heavy development folders.</strong></p>
</div>

## 🤔 What is it?
If you're a developer, your computer is likely filled with heavy temporary development folders like `node_modules`, `dist`, `build`, and `.next`. Often, these folders take up tens or even hundreds of gigabytes!

**Space Sweeper** scans all your disks locally in the background, calculates precisely how much space you can recover, and gives you a beautiful "Glassmorphism" UI to visualize and delete these dependencies with a single click.

Need to work on those projects again? Simply run `npm install` inside them to get the dependencies back. 

## ✨ Features
* **Full System Scan**: Automatically discovers available hard drives (C:, D:, etc.) and scans them asynchronously.
* **Safe by Design**: Deep exclusion of essential system folders (Windows, AppData), Python `venv` environments, and global SDKs (Flutter, Android).
* **Real-time Streaming**: Uses Server-Sent Events (SSE) to display folders the exact moment they are found, preventing browser hanging. 
* **Beautiful UI**: Modern animated Glassmorphism design built strictly with vanilla CSS and JS.
* **One-Click Cleanup**: Select all or intuitively uncheck specific folders before bulk deleting.

## 🚀 How to Run

1. Clone or download this repository.
2. Open terminal inside the project directory and install the dependencies:
```bash
npm install
```
3. Start the application:
```bash
npm start
```
4. Open your browser to `http://localhost:3000`

## ⚠️ Disclaimer of Warranty
**USE THIS TOOL AT YOUR OWN RISK.** Space Sweeper performs permanent deletion of files. Although strict limitations and sanity checks are programmed, the authors take **absolutely no responsibility** for any accidental data loss, deleted source code, or corrupted system states resulting from the use of this software. Always review the checklist before confirming deletion!

## 📜 License
This project is licensed under the MIT License - see the `LICENSE` file for details.

<br>

<div align="center">
  <p>Developed with ❤️ by <strong>Elazar</strong></p>
</div>

