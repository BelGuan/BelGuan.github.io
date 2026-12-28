# belinda guan's room

My personal site: a cosy low poly room, late at night. The old computer on the
desk starts up into a little 90s desktop with my projects, experience and
résumé. The radio plays, the lamp switches off, and three of the books are links.

Still a work in progress. The sketchbook is empty and some projects need
pictures.

## Run it

```
npm install
npm run dev
```

Then open http://localhost:5180. The first version of the room, made from
photos, is at `/?style=photo`. The résumé isn't in this repository, so that
window stays empty until there is a `public/resume.pdf`.

## Where things are

- `src/content.js`: all the words, links, songs and photo credits
- `src/Desk.jsx`: the room. `src/App.jsx`: the computer
- `art-styles/`: the three.js scenes the low poly pictures are drawn from
- `archive/`: scripts that made the music, the wallpaper, the icons and the photo room

React and Vite, no other libraries on the page. The photos in the first room are
by other people, credited on the site under "photo credits".
