# 📋 Table Viewer

Open a CSV, TSV, JSON or JSONL file in your browser, then sort, filter, summarize and export it. Your data is never uploaded.

**[▶ Try it with sample data](https://rjtpp.github.io/html-table-viewer/)** · [Get the HTML file](index.html) · [How to use it](#usage)

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/summary-dark.png">
  <img src="docs/images/summary-light.png" alt="Sample customer table filtered to the Enterprise plan, showing 4,965 of 25,000 rows, with a side panel summarizing the mrr column as statistics and a histogram">
</picture>

*The built-in sample data, filtered to one plan, with a summary of the `mrr` column.*

## Usage

1. Open the [live demo](https://rjtpp.github.io/html-table-viewer/) in a modern browser (Chrome, Edge, Firefox or Safari).
2. Click **Try sample data**, or load your own:
   - drag and drop a file anywhere on the page
   - **Open** (or `Ctrl/⌘+O`)
   - **Paste**, or paste with `Ctrl/⌘+V` on the start screen
3. Click a column header to sort. Open a column's menu and choose **Filter & summary…** to filter it or see its statistics.

If a CSV file was read the wrong way, use **Options** next to the file name to choose the format, the separator, or whether the first row holds column names. Then click **Reload**.

**To use it offline,** download [`index.html`](index.html) and open it. The whole app is that one file, with nothing to install and no network calls.

## Features

### Open

- **CSV and TSV.** The separator (comma, tab, semicolon or pipe) is detected automatically, or you can choose it. Quoted fields, line breaks inside quotes and a byte-order mark are all handled.
- **JSONL / NDJSON.** Lines that aren't valid JSON are skipped and reported with their line numbers.
- **JSON arrays,** including an object that wraps an array, such as `{"data": [...]}`. Nested objects are flattened into columns like `user.name`.
- **Large files.** Rows appear while the file is still loading, and the page stays responsive. In testing, a generated 1,000,000-row CSV (74 MB) loaded, sorted and searched in under a second each.

### Explore

- **Sort** by one column, or Shift+click to sort by more. Empty values always go last.
- **Search** every column, or **filter** each one by text conditions, number and date ranges, or true/false/empty.
- **Summarize a column:** filled and empty counts, unique values, min/max/mean/median, a histogram for numbers and dates, and the most common values. Click a common value in a text or true/false column to filter by it.
- **See long values in full.** Double-click a cell or press Enter to read and copy it, with JSON pretty-printed.

### Arrange and export

- **Columns:** show, hide, reorder (drag or arrows), pin to the left, resize (drag, or double-click to fit). The layout is remembered for each file.
- **Column types:** numbers, dates and true/false values are detected conservatively. For example, `00123` and long IDs stay text. You can change a column's type if the guess is wrong.
- **Export** the current view (search, filters, sort and visible columns) as CSV, TSV, JSONL or a JSON array.
- **Light and dark mode:** follows your system setting, with a manual switch. The layout adapts to narrow screens.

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

- Only your column layout and theme choice are saved, in `localStorage`.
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

After changing `src/`, run `npm run build` and commit the rebuilt `index.html` as well. The live demo and the download link use that file.

<details>
<summary>How the build works</summary>

- **Shared scope.** The files in `src/ui/` are joined in order inside one function, so they share variables and functions without `import`/`export`. The `src/engine/` files are joined the same way to make the worker's source.
- **Adding a file.** List it in `ENGINE_FILES` or `UI_FILES` in `build.mjs`.
- **Safety checks.** The build stops with an error on a syntax error, or if a source file contains `</script`, which would break the page.

</details>

## 📄 License

This project is released under the [MIT License](LICENSE).
