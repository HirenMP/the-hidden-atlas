import { useEffect, useRef, useState } from 'react'

const sources = [
  ['Poly Haven', 'Pine Forest collection and Montaigle ruins · CC0 1.0. Converted and compressed for the Babylon Lite demo.', 'https://polyhaven.com/collections/pine_forest'],
  ['Quaternius', 'Camp equipment, modular ruins, deer and fox. CC0 via trebeljahr/quaternius-showcase.', 'https://quaternius.com/'],
  ['Binomial · Basis Universal', 'Texture transcoding · Apache-2.0', 'https://github.com/BinomialLLC/basis_universal'],
  ['Google Fonts', 'Inter, Outfit and JetBrains Mono · SIL Open Font License', 'https://fonts.google.com/'],
  ['Runtime notices', 'React, React DOM, Three.js, React Three Fiber, Drei, React Three Postprocessing and React Three Rapier · MIT. Rapier · Apache-2.0. Postprocessing · zlib.', '/tideline-notices.txt'],
]

export function Credits({still, leave}: {still:boolean; leave:()=>void}) {
  const scroll = useRef<HTMLDivElement>(null)
  const [running,setRunning] = useState(!still)
  useEffect(() => {
    if (!running) return
    const timer = window.setInterval(() => {
      const el = scroll.current
      if (!el) return
      if (el.scrollTop + el.clientHeight >= el.scrollHeight - 1) setRunning(false)
      else el.scrollTop += 1
    }, 60)
    return () => clearInterval(timer)
  },[running])
  const pause = () => setRunning(false)
  return <>
    <div className="tide-roll" tabIndex={0} ref={scroll} role="region" aria-label="Credits and acknowledgements"
      onWheel={pause} onPointerDown={pause} onKeyDown={pause} onFocus={pause}>
      <h3>TIDELINE · The Lost Civilization</h3>
      <p>Forest Basin Campaign</p>
      <p><a href="https://github.com/HirenMP/tideline" target="_blank" rel="noreferrer">TIDELINE Project</a></p>
      <p>Repository contributors<br/>Hiren M P · karthikrs23</p>
      <h3>Sound &amp; illustration</h3>
      <p>Forest soundscape and musical cues synthesized in the browser with Web Audio. Streamside return drawn with the forest renderer. Morning at camp drawn in SVG.</p>
      <h3>Testing &amp; accessibility</h3>
      <p>Campaign and save regression suites in Node.js. Browser journeys with Playwright and Chromium, including keyboard, touch emulation and reduced motion.</p>
      <h3>Materials &amp; tools</h3>
      {sources.map(([name,copy,url]) => <p key={name}><a href={url} target="_blank" rel="noreferrer">{name}</a><br/>{copy}</p>)}
      <p><a href="https://creativecommons.org/publicdomain/zero/1.0/" target="_blank" rel="noreferrer">CC0 1.0 Universal</a></p>
      <em>Every river remembers.</em>
    </div>
    <div className="tide-actions">
      <button onClick={() => {
        const el = scroll.current
        if (!running && el && el.scrollTop + el.clientHeight >= el.scrollHeight - 1) el.scrollTop = 0
        setRunning(!running)
      }}>{running ? 'Pause credits' : 'Resume credits'}</button>
      <button onClick={leave}>Finish credits</button>
      <button onClick={leave}>Skip credits</button>
    </div>
  </>
}
