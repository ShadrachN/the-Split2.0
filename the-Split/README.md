# Splits

[Try the live app](https://the-split-proto.vercel.app)

I made Splits for high school and college track-and-field athletes who want an easier way to keep track of their season. You can log meet results, see your personal records and progress, and check the weather for meet day.

![Splits running, showing an event's personal record, season progress, results, and meet-day weather](docs/screenshot.png)

## Run it on your computer

You’ll need [Node.js 18 or newer](https://nodejs.org/). Clone the repo, install the packages, then start the app:

```sh
git clone https://github.com/ShadrachN/the-Split-proto.git
cd the-Split-proto
npm install
npm run dev
```

Vite will print a local address to open, usually `http://localhost:5173`.

## Where the weather comes from

When you add a result, Splits uses the Open-Meteo Geocoding API to find the meet location. It then looks for recorded weather from NOAA NCEI; if readings aren’t available, it shows an estimate from Open-Meteo instead.

There’s no API key or account to set up. The app’s Vite and Vercel configurations route NOAA requests for you. Results and optional accounts stay in your browser and don’t sync to other devices.

## What I’d work on next

I’d add secure accounts that sync results between devices, make a team view for coaches, and let athletes import results from TFRRS or Athletic.net.

## AI acknowledgement

I built Splits myself and wrote most of the project, with help from Claude (Anthropic). I used it to review the requirements and help with parts of the weather lookup, saving results, sign-in, accessibility, and motion features. I reviewed and changed the suggestions I used; the idea, screens, personal-record logic, and visual design are mine.
