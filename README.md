# BigQuery Release Notes Dashboard

A modern, high-fidelity web application built with **Python Flask** and **plain vanilla HTML, CSS, and JavaScript** that aggregates, parses, and displays Google Cloud BigQuery Release Notes, with a integrated Twitter/X share assistant.

## Features

- **Live Aggregator & XML Parser**: Parses the official BigQuery Atom release feed and separates compound single-day entries into individual updates (Features, Announcements, Deprecations, Bug Fixes, etc.).
- **Obsidian Dark Theme**: Designed with custom HSL dark mode, cards with hover animations, glassmorphic filter controls, and micro-interactions.
- **Search & Filters**: Real-time filtering by keyword, update type (Feature, Announcement, Changed, Deprecated, Bug Fix, General), and timeline (7/30/90 days).
- **Twitter/X Share Assistant**: Formulates a character-optimized tweet snippet for any selected release note, automatically managing the 280-character limit and linking back to the official documentation.
- **Cache Support**: Standard caching of feed results for 1 hour to optimize loading speeds and avoid redundant external calls, with automatic stale cache fallback if Google's server is offline.

## Project Structure

```
├── app.py                # Flask server, Atom feed fetcher, parser & caching logic
├── requirements.txt      # Python package dependencies
├── .gitignore            # Git exclusion rules
├── templates/
│   └── index.html        # Single-page interface layout and dialog components
└── static/
    ├── css/
    │   └── style.css     # UI styling, responsive design, and CSS transitions
    └── js/
        └── app.js        # State manager, real-time filters, and share logic
```

## Setup & Execution

### Prerequisites
- Python 3.10+
- `pip` or virtualenv support

### Local Installation
1. **Clone the repository**:
   ```bash
   git clone git@github-vysh:tocherry26-bit/bq-releases-notes.git
   cd bq-releases-notes
   ```

2. **Initialize a virtual environment**:
   ```bash
   python3 -m venv .venv
   source .venv/bin/activate  # On Windows: .venv\Scripts\activate
   ```

3. **Install dependencies**:
   ```bash
   pip install -r requirements.txt
   ```

4. **Run the application**:
   ```bash
   python app.py
   ```
   Access the dashboard at [http://localhost:5000](http://localhost:5000).

## License
This project is licensed under the MIT License - see the LICENSE file for details.
