# Changelog

## 0.4.1 — 2026-12-06

### New

- **Forecast**: click the weather to see the next 6 hours.
- **Next task** on the date line: the task due soonest, with a tick box to
  finish it right there.
- **Keyboard shortcuts**: `/` jumps to search, `n` adds a task. Click the
  page once first; a new tab starts with the cursor in the address bar.
- **Reorder bookmarks** by dragging one onto another.

### Changed

- Done tasks are cleared 7 days after you tick them.
- The dots on the date line are dimmer, so they no longer draw the eye.

### Fixed

- On a short window, the clock is no longer cut off at the top, and the page
  scrolls all the way down.
- Tasks could stop saving, with no message, once the list grew too big.
  Clearing old done tasks keeps it small.
- On a narrow window, the date line stays on one line; a long next-task name
  is shortened instead of wrapping and leaving a stray dot.

## 0.4.0 — 2026-11-26

A full redesign since 0.0.6.

### New

- **Weather** on the date line. The city is found automatically from your
  connection, or typed in settings. Celsius or Fahrenheit. Checked once a day.
- **Tasks panel**: add a task from a one-line field that opens in place, with
  a note, a date, and a clock-face time picker. Tasks are grouped into
  Overdue, Today and Later, with a checkbox, a short time tag, and a folding
  Done list.
- **Calendar**: a month view where busier days stand out, the next 7 days
  below, and tap a day to see only its tasks.
- **Command bar**: the search bar also calculates, opens addresses, and runs
  actions.
- **Dev servers**: finds apps running on localhost (optional; asks for access
  first).
- **Side panel** for wallpapers, the reading list, and settings.
- **Reading list**: save any page from the right-click menu.
- **Right-click menu**: save to reading list, add to tasks, bookmark a page,
  set an image as the wallpaper.
- **24-hour clock** option.

### Changed

- New look throughout, after Material 3 Expressive: solid tonal surfaces
  coloured from the wallpaper, and smooth motion.
- Clock: two-digit hours, a drawn colon, and a full-size dimmed AM/PM.
- Recent tabs and the reading list share one tabbed section.
- Text stays readable over bright wallpapers.
- Bookmark icons now load from Chrome's own saved icons: instant, and no
  download each time.

### Fixed

- The right panel keeps its width when the window is resized.
- Saved tabs and tasks no longer get lost or corrupted.
- Unsafe link types are blocked.

### Permissions

- New: `favicon` (Chrome only, shows no install warning) — reads site icons
  from the browser's own store.
- Localhost access stays optional and is only requested when you turn on dev
  servers.
