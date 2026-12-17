# Minimalist Investigative Motion Graphics

A React/Vite canvas animation project with an in-app video export control. The rendered 1080p video is included at `public/minimalist-investigative-motion-graphics.mp4` and is served at `/minimalist-investigative-motion-graphics.mp4` by Vite.

## Run locally

```bash
npm ci
npm run dev
```

Open the local URL printed by Vite. In the player controls, click **Export** once. The app records the full animation and starts a browser download when it finishes (about 19 seconds). Captions are included; selected voice-over and enabled sound design are recorded when browser support permits. The browser saves MP4 where `MediaRecorder` supports it, otherwise WebM.
