# Changelog

## 0.5.2 — 2026-12-26

### New

- **Right-click menu** on the new tab: change wallpaper, next wallpaper, add
  a bookmark, add a task, settings. Shift + right-click still gives the
  browser's menu.

### Removed

- **Photo of the day**. The random photos were often poor wallpapers. If you
  had it on, you now see the first wallpaper of the collection.

## 0.5.1 — 2026-12-13

### Changed

- **Wallpaper**: a new install starts on the first wallpaper of the
  collection, not the photo of the day. The photo of the day is still in the
  side panel.
- **Dev servers**: each server shows its port, its page title and a Running
  dot. The rescan button is gone; the list updates by itself.
- **Dev servers** are off by default. Turn them on in settings, which asks for
  localhost access.
- **Reading list** on the new tab is off by default. Turn it on in settings.

### Fixed

- Task rows no longer jump when you hover them.
- A page with a long address no longer stretches its card in Recent tabs or
  the reading list.

## 0.5.0 — 2026-12-06

### New

- **Wallpaper of the day**: a new photo from the internet every day
  (Unsplash, through Picsum), with the photographer's name in the side panel.
  It is the default.
- **Your own wallpaper**: pick an image file in the side panel.
- **Bookmark folders**: drop one bookmark on another to make a folder, like
  on a phone. Drag a bookmark out of an open folder to take it out. Rename or
  ungroup from the right-click menu.
- **Repeating tasks**: daily, on weekdays, weekly or monthly. Ticking one
  moves it to its next date.
- **Search everything**: the search bar also finds your bookmarks, tasks and
  reading list. Use the arrow keys to pick, Enter to open.
- **Open side panel** from the right-click menu on the new tab.

### Changed

- Wallpapers are no longer part of the extension. Each one downloads the
  first time you pick it, then stays on your computer. The extension is about
  half the size.
- Bookmarks move smoothly while you drag them; the others slide out of the
  way.
- The Saved tab: one Save page button, pages grouped by day, and a tick to
  mark a page read.
- AM/PM takes the theme colour.
- When a task can't be saved, you are told why, with a button to clear done
  tasks and try again.

### Fixed

- Enter now submits the add and edit bookmark dialogs.
- Bookmark icons inside folders no longer show a globe.
- The right-click items meant for web pages no longer show on the new tab.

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
