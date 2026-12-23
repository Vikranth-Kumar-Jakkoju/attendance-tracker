# Attendance Tracker

A lightweight, mobile-friendly web application that helps college students track subject-wise attendance and immediately see how many classes they can skip or must attend to meet their target percentage.

## Problem Statement

Students often struggle to keep track of their attendance across multiple subjects. Calculating current percentages by hand is tedious, and it is even harder to figure out how many classes can be safely missed—or how many consecutive classes must be attended—to stay above a required attendance threshold.

## Solution

**Attendance Tracker** gives students an at-a-glance dashboard for every subject and their overall attendance. With one tap on **Present** or **Absent**, percentages, progress bars, and actionable advice update immediately and are saved automatically in the browser.

## Features

- Add and delete subjects (with confirmation before deletion).
- Record initial attended and held class counts.
- Mark **Present** or **Absent** on any subject card with instant recalculation.
- Editable attendance target percentage (defaults to `75%`, configurable from `1%` to `99%`).
- Automatic attendance percentage calculation (`No classes yet` when `0` classes are held).
- Actionable advice per subject:
  - **On Track (green):** `"You can skip N classes"`
  - **Below Target (red):** `"Attend the next N classes"`
- **Subject-wise Attendance Analytics:** 0–100% horizontal progress bar per subject with a dynamic target marker and legend that updates as the target or attendance changes.
- **What-if Attendance Planner:** In-card hypothetical planner (`Classes I will attend` and `Classes I will miss`) showing a 1-decimal projected percentage, status badge, and progress bar without altering saved attendance or `localStorage`.
- **CSV Attendance Export:** **Export CSV** button that downloads `attendance-report.csv` (`name,attended,held,percentage`) with proper CSV quoting and spreadsheet formula-injection protection (`=`, `+`, `-`, `@` prefixed with `'`).
- Overall attendance summary with total attended/held counts, percentage, status badge, and progress bar.
- Automatic persistence in the browser using `localStorage` (`attendance-v1`), with safe fallback if stored data is missing or invalid.
- Responsive, mobile-first interface (tested at `360px` mobile width and desktop widths).
- Client-side input validation with clear inline error messages.

## Technology Stack

- **HTML5:** Semantic structure and accessible form labels.
- **CSS3:** Mobile-first responsive layout with clear visual hierarchy and status indicators.
- **Vanilla JavaScript:** Fast, dependency-free calculation engine and DOM updates.
- **Browser `localStorage`:** Zero-backend client-side persistence.
- **GitHub Pages:** Free, simple static site hosting.

This lightweight stack was chosen because it requires no build step, no external dependencies, no server, and can be opened directly in any modern browser or deployed to GitHub Pages in minutes.

## Project Structure

```text
attendance-tracker/
├── index.html
├── style.css
├── logic.js
├── app.js
├── tests.html
└── README.md
```

## How to Run Locally

No build tools or package installation are required.

1. Download or clone this repository.
2. Open the project folder (`attendance-tracker`).
3. Open `index.html` in any modern web browser.
4. To run the calculation engine unit tests, open `tests.html` in your browser—the tests run automatically on page load and display the pass/fail summary.

## Live Demo

`https://YOUR-GITHUB-USERNAME.github.io/attendance-tracker/`

> **Note:** Update `YOUR-GITHUB-USERNAME` with your GitHub username after deploying the repository to GitHub Pages.

## AI Tools Used

- **Google Antigravity:** Used for AI-assisted code implementation and verification.
- **ChatGPT:** Used for project planning, prompt preparation, implementation guidance, and code review.

## Limitations

- All data is stored locally in the current browser using `localStorage`.
- There is no user login or cloud synchronization.
- Data is not automatically shared between different devices or browsers.
