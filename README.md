# FocusStudy — Pomodoro Timer with Tasks 🍅

A simple, student-friendly **Pomodoro study timer** with built-in task management.
Plan what to study, focus in timed sessions, take proper breaks, and track how
much you actually studied today.

Built with plain **HTML, CSS and JavaScript** — no frameworks, no build step.

## Features

- ⏱️ **Pomodoro timer** — Focus (25 min), Short Break (5 min) and Long Break (15 min),
  with an animated progress ring and the remaining time in the browser tab title
- ⚙️ **Custom durations** — change focus and break lengths to match your routine
- 🔁 **Automatic cycle** — after every 4 focus sessions, a long break is suggested
- ✅ **Study tasks** — add tasks with subject tags (Philosophy, Nai Talim,
  Biological Science, General, Other), mark them done, or delete them
- 🎯 **Active task** — click a task to focus on it; each completed focus session
  adds a 🍅 pomodoro count to that task
- 📊 **Daily statistics** — sessions completed, focus minutes and tasks done today
- 🔔 **Alerts** — sound beep and browser notification when a session ends
- 🌙 **Dark mode** — easy on the eyes for night study
- 💾 **Offline & private** — everything is stored in your browser's localStorage;
  no account, no server, no tracking

## How to Run

1. Clone the repository:
   ```bash
   git clone https://github.com/AmanMz07/study-pomodoro-timer.git
   ```
2. Open `index.html` in any modern browser — that's it.

Or serve it locally:

```bash
npx serve .
```

## Tech Stack

| Part      | Technology              |
| --------- | ----------------------- |
| Structure | HTML5                   |
| Styling   | CSS3 (variables, grid)  |
| Logic     | Vanilla JavaScript      |
| Storage   | Browser `localStorage`  |

## Project Structure

```
study-pomodoro-timer/
├── index.html   # Page structure
├── style.css    # Styles, light + dark theme
├── script.js    # Timer, tasks, statistics, storage
├── README.md
└── LICENSE
```

## Roadmap

- [ ] Weekly study report chart
- [ ] Custom subject tags
- [ ] Export study history as CSV
- [ ] PWA support for installing on mobile

## Contributing

Issues and pull requests are welcome! If you have an idea to make studying
easier for students, open an issue or send a PR.

1. Fork the repository
2. Create a branch: `git checkout -b feature/my-idea`
3. Commit your changes
4. Open a pull request

## License

This project is licensed under the [MIT License](LICENSE).

---

Built by [Aman Minj](https://github.com/AmanMz07) — an independent developer
building AI-powered educational tools and accessible learning platforms.
