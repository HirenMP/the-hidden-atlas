// Thin-line instrument icons for the field HUD. Original drawings for this project (24 px grid, 1.5 px
// stroke, currentColor); they replace the emoji the HUD used before. Purely decorative: every control that
// shows one also has a visible label or an accessible name, so each icon is aria-hidden.

export type HudIconName =
  | 'journal' | 'map' | 'settings' | 'touch' | 'keys' | 'home' | 'kit'
  | 'mist' | 'rain' | 'sound' | 'muted' | 'needle' | 'contour' | 'act'

const PATHS: Record<HudIconName, string> = {
  // A stitched field book, open at the spine.
  journal: 'M4 5.5c2.6-.9 5.3-.6 8 1v12.5c-2.7-1.6-5.4-1.9-8-1zM20 5.5c-2.6-.9-5.3-.6-8 1M20 5.5V18c-2.6-.9-5.3-.6-8 1',
  // A sheet folded in three, with one survey line.
  map: 'M3.5 6.5 9 4.5l6 2 5.5-2v13l-5.5 2-6-2-5.5 2zM9 4.5v13M15 6.5v13M5.5 12.5c1.5-1 3-.6 4.5.3s3.4 1.2 5 0 3-.9 3.5-.3',
  // Three sliders on a panel: settings without a cog.
  settings: 'M5 6h14M5 12h14M5 18h14M9 4.5v3M15 10.5v3M7.5 16.5v3',
  // A thumb-pad ring.
  touch: 'M12 4.5a7.5 7.5 0 1 0 0 15 7.5 7.5 0 0 0 0-15zM12 9.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5z',
  // A key plate with five keys.
  keys: 'M3.5 7h17v10h-17zM7 10.5h1M11.5 10.5h1M16 10.5h1M8 14h8',
  // An arched doorway, as in the atlas symbol.
  home: 'M5.5 20V11a6.5 6.5 0 0 1 13 0v9M5.5 20h13M10 20v-5a2 2 0 0 1 4 0v5',
  // A satchel with a flap.
  kit: 'M4.5 8.5h15V19h-15zM9 8.5V6.5a3 3 0 0 1 6 0v2M4.5 12h15M11 12v2.5h2V12',
  // Low cloud over a ground line.
  mist: 'M7 14.5a3.5 3.5 0 0 1 .6-7 5 5 0 0 1 9.3 1.5 3 3 0 0 1-.4 5.5zM4 18h16M7 20.5h10',
  // Cloud with falling lines.
  rain: 'M7 13.5a3.5 3.5 0 0 1 .6-7 5 5 0 0 1 9.3 1.5 3 3 0 0 1-.4 5.5zM8.5 16l-1 3M12.5 16l-1 3M16.5 16l-1 3',
  // A horn with two sound arcs.
  sound: 'M4.5 9.5h3l4.5-3.5v12l-4.5-3.5h-3zM15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11',
  // The horn, crossed out.
  muted: 'M4.5 9.5h3l4.5-3.5v12l-4.5-3.5h-3zM15.5 9.5l5 5M20.5 9.5l-5 5',
  // A compass needle pointing up; rotated by the caller.
  needle: 'M12 3.5 15 12l-3 8.5L9 12zM9 12h6',
  // Three nested contour lines.
  contour: 'M4 17c2-4 5-6 8-6s6 2 8 6M7 17c1.3-2.4 3-3.5 5-3.5s3.7 1.1 5 3.5M10 17c.6-1 1.2-1.5 2-1.5s1.4.5 2 1.5',
  // A hand lens over a mark.
  act: 'M10.5 4.5a6 6 0 1 0 0 12 6 6 0 0 0 0-12zM15 15l5 5M8.5 10.5h4',
}

export default function HudIcon({ name, className }: { name: HudIconName; className?: string }) {
  return (
    <svg className={'hud-icon' + (className ? ' ' + className : '')} viewBox="0 0 24 24" width="18" height="18"
      fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"
      aria-hidden="true" focusable="false">
      <path d={PATHS[name]} />
    </svg>
  )
}
