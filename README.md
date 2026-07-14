# BigQuery Release Notes Dashboard & X/Twitter Composer

A beautiful, premium web application built with **Python Flask** for the backend and **vanilla HTML, CSS, and JavaScript** for the frontend. The application pulls the BigQuery release notes XML feed directly from Google Cloud, parses it dynamically, and offers a dashboard interface to filter, search, and tweet about specific updates.

## Key Features

1. **Daily Feed Splitter**: Automatically parses daily entries and separates multiple updates under each day into individual, distinct cards categorized by type (e.g., `Feature`, `Change`, `Deprecation`, `Resolved`).
2. **Dashboard Filters**: Filter updates by category (Feature, Change, Deprecation, Resolved, and General) with dynamic counts that update in real-time as you search.
3. **Snappy Client-Side Search**: Instant filtering as you type, matching against dates, descriptions, or release types.
4. **Interactive Tweet Composer**:
   - Selecting a card instantly populates a compose deck.
   - Includes **three pre-configured template styles** (Announcement, Quick Tip, Minimal Link) to auto-format tweets.
   - Custom Twitter-spec character count meter (which correctly calculates any URL as exactly 23 characters, matching X/Twitter's shortener rule).
   - Circular progress ring indicating remaining character limit (changes color to orange/red as limits are reached).
5. **Polished Design & Micro-animations**:
   - Sleek **dark theme** by default with support for a cohesive **light theme** (persisted in local storage).
   - Ripple animations, pulse states, rotating loaders, and custom skeleton shimmer cards during loading states.
   - Interactive card selections with glowing borders.
   - Smooth floating toast notification system for copying links or status updates.

---

## File Structure

```
bigquery-release-notes-app/
│   app.py                  # Flask server and XML/Atom parsing engine
│   README.md               # Setup and project details
│
├───static/
│   ├───css/
│   │       style.css       # Layout grid, typography, cards, themes, animations
│   └───js/
│           app.js          # State management, filter controller, character counter
│
└───templates/
        index.html          # HTML structure, skeleton loader, SVG graphics
```

---

## How to Run

Since Python and its virtual environment are already fully configured in this workspace, starting the application takes just one step:

### Run the App
Open your terminal inside this directory and run the following command:
```powershell
& .venv\Scripts\python.exe app.py
```

Or if you are in the directory using cmd:
```cmd
.venv\Scripts\python.exe app.py
```

The server will start on **`http://127.0.0.1:5000`**. Open this URL in your web browser to view the application!

### Quick Actions inside the UI:
- **Refresh**: Click the **Refresh** button in the header. The spinner will rotate and trigger a feed refetch, bypassing any backend caches.
- **Toggle Theme**: Click the Sun/Moon icon in the top right to switch between dark and light modes.
- **Copy Link**: Click **Copy Link** on any release card to copy the official Google Cloud BigQuery documentation link directly.
- **Draft Tweet**: Click anywhere on a card (or click **Draft Tweet**) to open the composer. Select a template style, make edits, and click **Share on X** to open the Twitter composer window pre-filled with your text.
