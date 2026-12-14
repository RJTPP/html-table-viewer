# 📋 Table Viewer

[▶ Live Demo](https://rjtpp.github.io/html-table-viewer/)

A single-file viewer for **CSV**, **TSV**, **JSON** and **JSONL / NDJSON** files, with no dependencies.
Open a file, then sort, filter, summarize and export it, all in your browser. It works offline and nothing is uploaded.

## Features

- **One HTML file.** No build step, no libraries, no network calls. Save `index.html` and open it.
- **Large files.** Files are read in a background worker, so the page stays responsive. Rows appear while the file is still loading. In testing, a generated 1,000,000-row CSV (74 MB) loaded, sorted and searched in under a second each.
- **Smooth scrolling.** Only the visible rows are drawn, so long tables scroll without paging.
- **Formats**
  - CSV and TSV. The separator (comma, tab, semicolon or pipe) is detected automatically, or you can choose it. Quoted fields, line breaks inside quotes and a byte-order mark are all handled.
  - JSONL / NDJSON. Lines that aren't valid JSON are skipped and reported with their line numbers.
  - JSON arrays. Also works for an object that wraps an array, such as `{"data": [...]}`.
  - Nested objects are flattened into columns like `user.name`.
- **Column types.** Numbers, dates and true/false values are detected conservatively. For example, `00123` and long IDs stay text. You can change a column's type if the guess is wrong.
- **Sorting.** Click a column header to sort, and Shift+click to sort by more columns. Empty values always go last.
- **Search and filters**
  - Search across every column.
  - Filter each column by type: text conditions, number and date ranges, or true/false/empty.
- **Column summaries.** Filled and empty counts, unique values, min/max/mean/median, a histogram for numbers and dates, and the most common values. Click a common value to filter by it.
- **Columns.** Show, hide, reorder (drag or arrows), pin to the left, resize (drag, or double-click to fit). The layout is remembered for each file.
- **Cells.** Long values are cut short in the table. Double-click a cell or press Enter to see the full value, with JSON pretty-printed, and copy it.
- **Export.** Saves the current view (search, filters, sort and visible columns) as CSV, TSV, JSONL or a JSON array.
- **Light and dark mode.** Follows your system setting, with a manual switch. On narrow screens the layout adapts and panels open as a bottom sheet.

## Usage

1. Open `index.html` in a modern browser (Chrome, Edge, Firefox or Safari), or use the [live demo](https://rjtpp.github.io/html-table-viewer/).
2. Load data in any of these ways:
   - drag and drop a file anywhere on the page
   - **Open** (or `Ctrl/⌘+O`)
   - **Paste**, or paste with `Ctrl/⌘+V` on the start screen
   - **Try sample data**
3. If a CSV file was read the wrong way, use **Options** next to the file name to choose the format, the separator, or whether the first row holds column names. Then click **Reload**.

## Keyboard

| Key | Action |
| --- | --- |
| `/` | Search |
| Arrow keys, `Tab`, `PageUp/PageDown`, `Home/End` | Move between cells |
| `Ctrl/⌘` + arrow | Jump to the first or last row or column |
| `Enter` | Show the full value of the selected cell |
| `Ctrl/⌘+C` | Copy the selected cell |
| `Esc` | Close a menu or panel, or clear the search |

## Notes

- Everything runs in your browser. Data is never uploaded. Only your column layout and theme choice are saved, in `localStorage`.
- How large a file can be depends on the browser's memory, because the whole file is kept in memory while you view it.
- JSON exports turn number and true/false columns back into numbers and booleans when that doesn't change the value. Everything else is exported as the original text.

## 🛠️ Development

The `index.html` you download is generated. The source lives in `src/` and is split into small files. A build script with no dependencies joins them back into the one self-contained file. You need Node.js 20 or newer. There is nothing to install.

```
src/
  index.html      page markup, with {{css}}, {{engine}} and {{ui}} placeholders
  styles.css
  engine/         background worker: reading, parsing, types, sort/filter, stats, export
  ui/             page code: grid, header, panels, columns, loading, keyboard…
tests/            node:test tests for the engine and the built file
build.mjs         joins src/ into index.html
```

| Command | What it does |
| --- | --- |
| `npm run build` | Build `index.html` from `src/` |
| `npm run watch` | Rebuild whenever a file in `src/` changes |
| `npm test` | Run the tests, including a check that `index.html` matches `src/` |
| `npm run check` | Only check that `index.html` is up to date |

How the build works:

- **Shared scope.** The files in `src/ui/` are joined in order inside one function, so they share variables and functions without `import`/`export`. The `src/engine/` files are joined the same way to make the worker's source.
- **Adding a file.** List it in `ENGINE_FILES` or `UI_FILES` in `build.mjs`.
- **Safety checks.** The build stops with an error on a syntax error, or if a source file contains `</script`, which would break the page.
- **Commit the build.** After changing `src/`, run `npm run build` and commit the rebuilt `index.html` as well. The live demo and the download link use that file.

## 📄 License

This project is released under the [MIT License](LICENSE).
