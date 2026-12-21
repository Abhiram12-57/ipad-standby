# iPad StandBy Smart Display

A static dashboard for an iPad 3 on iOS 9.3.5/9.3.6. The Home screen has three widgets. Clock opens directly into fullscreen StandBy, Calendar manages local events, and Weather shows real conditions and forecasts for Hyderabad. Settings and Home remain available in the bottom dock.

## Use the hosted app

Open [iPad StandBy Smart Display](https://abhiram12-57.github.io/ipad-standby/) in Safari. To install it, choose **Share → Add to Home Screen**.

Settings and calendar events saved on a local server stay with that browser origin. To transfer them, copy a backup from **Settings → Data** on the local copy and import it on the hosted copy. Keep backup files outside the public repository.

## Publish future updates

GitHub Pages serves the root of the `main` branch. Keep asset paths relative so they resolve under `/ipad-standby/`. If CSS or JavaScript changes, update its version query string in `index.html` so browsers fetch the new revision.

After testing locally, stage only the release files you changed, review them with `git diff --cached`, and run:

```powershell
git commit -m "Describe the update"
git push origin main
```

Check the [GitHub Actions deployment](https://github.com/Abhiram12-57/ipad-standby/actions) and then reload the hosted app to verify the update.

## Run on the local network

From the project directory in PowerShell:

```powershell
python -m http.server 8000 --bind 0.0.0.0
```

Connect the laptop and iPad to the same trusted Wi-Fi network and open `http://<laptop-ip>:8000/` in Safari. Use `ipconfig` to find the laptop’s active Wi-Fi IPv4 address. If the laptop can reach the page and the iPad cannot, check Wi-Fi client isolation and the Windows Private-profile inbound rule for TCP 8000. Keep the firewall enabled and limit the rule to the local subnet. Stop the server with Ctrl+C when finished.

In Safari, choose **Share → Add to Home Screen** and open the app from its icon. The app sizes to the available space in Safari and standalone mode. Use the iPad Auto-Lock settings and power supply for extended use. The app controls its own dimming only.

## Clock and performance

The ghost companion roams around the Dashboard and fullscreen clock with changing expressions and short adventures. It climbs and slides down the clock, catches stars, hides, cooks, cleans the digits, performs magic, skateboards, rides a balloon or a spaceship, flies a paper plane, chases butterflies, runs from a friendly monster and meets a little ghost friend. It reacts to fresh weather data, wears seasonal accessories, becomes sleepy at night, and celebrates each new hour with a larger clock pull and midnight fireworks. Sometimes it zooms up to greet you or performs a brief pretend screen-crack gag that clears automatically. In fullscreen it approaches the clock shortly before each new minute and pulls the changed digits or minute hand into place. Tap it to trigger a random reaction. Hide it using **Settings → Dashboard → Show ghost companion**. It pauses while the page is hidden and stays out of Calendar, Weather, and Settings.

Playground scenes also include vacuuming, linked portals, a decorated cottage, a friendly dragon duel, treasure digging, a silent visual concert, animated dreams, sports, antigravity, windy-weather kite flights, time-machine costume changes, glass knocks, kisses and temporary doodles. Ghost parades, comet visits and rare golden treasure can appear at unpredictable times, with a maximum of three rare surprises per device per local day. The daily count and next eligible time are stored locally.

The ghost can also shape-shift into a ghost cat, slime, bat and cloud, chase its accidental copies, and mix unpredictable potions. The potion effects include giant, tiny, rainbow, upside-down, slime and clone surprises. Each effect clears automatically, and the minute-change pull takes priority over an adventure.

The ghost engineer world uses smooth illustrated expressions, props and transformations. Fullscreen lighting and the tiny workshop follow your local morning, afternoon, evening and configured night hours. It has breakfast, services the clock, winds down and sleeps in a pod at night, waking for each minute change. Its age advances by real calendar days from the first visit, with daily routines, adventure history, favorites and keepsake milestones saved locally on this browser. Returning after time away advances the calendar age while only completed adventures enter its history.

The workshop also has an evolving garden, seasonal lighting, secret rooms unlocked as the ghost ages, mechanical explorations and time guardians that visit near 00:00, 06:00, 12:00 and 18:00. The ghost checks the stars on occasional night watches. Its robot, telescope and rocket projects require three, four and five separate completed workdays respectively, with progress and finished builds retained across reloads. Open **Settings → Ghost life → Open ghost diary** for daily memories and project details. Optional birthdays and anniversaries use MM-DD and are stored locally, along with the ghost's diary and progress. Fixed-calendar holidays also receive celebrations.

**Settings → Ghost wardrobe** offers 32 unofficial illustrated comic, elemental-fantasy and cinema-inspired outfits, along with the original engineer appearance. Daily random mode chooses from a shuffled collection that persists locally, so the same costume stays selected throughout the local day and outfits do not repeat until the collection has cycled. Each costume has a themed visual power scene and subtle background lighting; the ghost keeps its current outfit during ordinary adventures, returning to the base ghost during sleep or shape-shifting. All artwork is custom mascot costume art, with the Genshin-inspired elemental outfits using original fantasy designs.

Tap the clock or its dock icon. Swipe left or right to switch among StandBy Digital, Animated Flip, Classic Static Flip, Analog, Night Clock, Minimal Clock, and Smart StandBy. Tap anywhere to reveal controls, then choose **Dashboard** to exit. The controls hide after eight seconds. Escape returns to Dashboard when using a keyboard.

- Animated Flip has Off, Lite (250 ms), and Realistic (440 ms). Only changed numerals fold. Static Flip always changes instantly. Settings includes a preview.
- The animation uses individual top and bottom flaps with a horizontal hinge and has a timed cleanup fallback. A long suspension snaps to the right time. Unsupported transforms use the static face.
- Smart StandBy shows the current month and the next event. Enable its optional weather in Settings as needed.
- **Best for old iPad** selects Ultra Lite, a black display, no seconds, Animated Flip with Lite motion, minimal clock details, and direct StandBy launch. Any setting remains editable. Use Classic Static Flip for the least rendering work.
- With seconds off, the fullscreen clock schedules updates on minute boundaries. It also observes pending calendar reminder deadlines. Hidden pages pause visual work. Weather requests start only from a view that needs weather and are canceled when that view no longer needs them.

## Calendar, weather, and saved data

- Calendar preserves the existing event store. Select a date in the expanded view to add or edit an event. Blank time means all day. Visual reminders can appear while the dashboard is active. On resume, the display can show a reminder up to 90 seconds late. It skips older reminders.
- Weather uses Open-Meteo over HTTPS with XMLHttpRequest. It refreshes about every 30 minutes while needed. The detailed view includes hourly data when available, a four-day forecast, and conditions. Failed requests show timestamped stale data when cached, or Weather unavailable when there is no cache. Retry from Weather.
- Use Settings → Data to copy a JSON backup of preferences and calendar events. Import validates records and asks before replacing events. Reset preferences leaves events in place.
- Display preferences use a new key and migrate compatible preferences from the previous release. Legacy saved data and media are left in place. LocalStorage is scoped to the browser and exact URL origin. If storage is unavailable, changes can apply until reload.

## Implementation

`app.js` handles routing, viewport fitting, gestures, and scheduling. `clock.js` handles time display and temporary flip layers. `calendar.js` handles events, the month grid, and visual reminders. `weather.js` owns forecast requests and cache. `settings.js` owns preference validation, storage, and grouped settings. The calendar editor, weather detail panel, and settings controls initialize on first open.

## Physical iPad test checklist

1. Verify Safari and the Home Screen icon in both orientations. Check the dock, viewport resizing, tap targets, and scrollable forms.
2. Open each face. Swipe, tap to reveal, use Dashboard to exit, and rotate in fullscreen. Check direct launch after applying **Best for old iPad**.
3. Preview Lite and Realistic and observe a real minute rollover. Suspend and reopen Safari during a flip. Verify that the current time appears immediately.
4. Create, edit, export and reimport an event. Check an active-page visual reminder and reload persistence.
5. Refresh Hyderabad weather. Verify an hourly forecast, then disconnect Wi-Fi and confirm that cached values are labeled stale.
6. Compare Lite and Static Flip over a longer session. Check actual touch response and heat or battery drain on the iPad.

The physical iPad checks passed before the v3.0.1 deployment.
