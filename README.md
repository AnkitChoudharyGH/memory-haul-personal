# For You — a little photo haul

A personal React + TypeScript photo album, built with Vite. Includes a welcome screen, a draggable floating carousel with 20 photographs, favorites saved to the current browser, and a closing love note. Responsive on mobile and desktop, with keyboard navigation, reduced-motion support, and a static fallback for the photo canvas.

```sh
npm install
npm run dev
```

Open the local URL printed by Vite. `npm run build` produces `dist/`; `npm run preview` previews that build. `npm run lint` checks the source.

## Personalize

- `src/App.tsx`: welcome copy, photo titles, captions, closing note, and navigation.
- `src/photos.ts`: photo list and accessible descriptions. Files live in `public/photos/`.
- `src/components/PhotoScene.tsx`: GPU particle photo-to-sphere transitions.
- `src/components/CrystalizedBall.jsx` and `.css`: React Bits background source supplied in the attached integration prompt, using `ogl`.
- `src/App.css`: layout and the supplied `.btn-34` hover button style, adapted for keyboard focus and disabled states.

Favorites stay on the current browser and device; no account or server storage is used. The background can be paused from the header. The app is local and has not been deployed.

## Floating carousel

Drag with a mouse, swipe on a touch screen, or use Back/Next and arrow keys to browse. The centered photo controls the title and caption above the carousel. Click any photo to open the full-resolution viewer. The 17 added WhatsApp photos are stored alongside the original three in `public/photos/`; edit their text in `src/photos.ts`. Existing favorites retain their original photo indices.

## Background music

Set `VITE_BACKGROUND_AUDIO_URL` in `.env.local` to a direct audio file URL, or place the song in `public/audio/our-song.mp3` and set it to `/audio/our-song.mp3`. Restart Vite after changing environment variables. Use an audio file you have permission to use; a Spotify track link is not a direct audio source. Music loops at 15% volume after the first user interaction. The top-right icon mutes/unmutes it. The supplied Zehnaseeb MP3 in `public/audio/zehnaseeb.mp3` is the default soundtrack; no environment setup is needed.

Music defaults to unmuted at 15% volume. Mute/unmute choices persist in IndexedDB (`photo-haul-preferences`, `settings`, `music-muted`). Saved settings are loaded before playback; a saved mute stays muted. Browsers may require a click or tap before playing audio. Autoplay restrictions do not change the saved preference. If storage is unavailable, controls still work for the current visit.

## GitHub Pages

The `.github/workflows/deploy.yml` workflow builds and deploys pushes to `main`. In the repository, select **Settings → Pages → Source → GitHub Actions**. Asset paths support a repository subdirectory. Deployment requires a GitHub repository and authenticated push access.
