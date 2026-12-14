import { useEffect, useRef, useState } from 'react'
import { Camera2D } from '../engine/camera'
import { resolveMovement } from '../engine/collision'
import { CAMP_SITE, MAP_HEIGHT, MAP_WIDTH, generateForestObstacles } from '../engine/forestMap'
import {
  drawCampsite, drawExplorerCharacter, drawForestGround, drawForestPaths, drawForestRiver,
  drawRocks, drawTreeCanopies, drawTreeTrunksAndRoots,
} from '../engine/forestRenderer'
import TempleTouchControls from '../temple/TempleTouchControls'


// A fixed view of the existing camp approach, shared by both graphics modes.
export function StreamWalk({ onArrive, onRead, still }: {
  onArrive: () => void; onRead: () => void; still: boolean
}) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const keys = useRef<Record<string, boolean>>({})
  const [near, setNear] = useState(false)
  useEffect(() => {
    const ctx = canvas.current?.getContext('2d')
    if (!ctx) return
    const camera = new Camera2D(MAP_WIDTH, MAP_HEIGHT)
    camera.resize(440, 260)
    camera.follow({x: 580, y: 460}, true)
    const map = generateForestObstacles()
    const {x,y,tentWidth:w,tentHeight:h,fireRadius} = CAMP_SITE
    const circles = [...map.trees.map(t => ({x:t.x,y:t.y,radius:t.trunkRadius})),
      ...map.rocks, {x:x+40,y:y+40,radius:fireRadius}]
    const tent = { x:x-w/2, y:y-h/2, width:w, height:h }
    const p = {x: 680, y: 440, facingAngle: Math.PI, walkCycle: 0, isMoving:false, isSprinting:false}
    const down = (e: KeyboardEvent) => {
      if (!/^(Key[ASDW]|Arrow(Up|Left|Down|Right))$/.test(e.code)) return
      e.preventDefault()
      keys.current[e.code] = true
    }
    const up = (e: KeyboardEvent) => { keys.current[e.code] = false }
    const clear = () => { keys.current = {} }
    window.addEventListener('keydown',down)
    window.addEventListener('keyup',up)
    window.addEventListener('blur',clear)
    let frame = 0
    let before = performance.now()
    const render = (now:number) => {
      const k = keys.current
      const dx = +!!(k.KeyD || k.ArrowRight) - +!!(k.KeyA || k.ArrowLeft)
      const dy = +!!(k.KeyS || k.ArrowDown) - +!!(k.KeyW || k.ArrowUp)
      const step = Math.min(5, (now-before)*.105) / (Math.hypot(dx,dy) || 1)
      before = now
      const next = resolveMovement(p,{x:dx*step,y:dy*step},14,circles,[tent],MAP_WIDTH,MAP_HEIGHT)
      p.x = Math.min(735, Math.max(404, next.x))
      p.y = Math.min(558, Math.max(380, next.y))
      p.isMoving = Boolean(dx || dy)
      if (p.isMoving) { p.facingAngle = Math.atan2(dy,dx); p.walkCycle += step*.08 }
      setNear(Math.hypot(p.x-x,p.y-y) < 85)
      const time = still ? 0 : now
      ctx.setTransform(2,0,0,2,0,0)
      drawForestGround(ctx,camera,440,260,time)
      drawForestPaths(ctx,camera)
      drawForestRiver(ctx,camera,time)
      drawCampsite(ctx,camera,CAMP_SITE,time,[])
      drawRocks(ctx,camera,map.rocks)
      drawTreeTrunksAndRoots(ctx,camera,map.trees)
      drawExplorerCharacter(ctx,camera,p)
      drawTreeCanopies(ctx,camera,map.trees,p)
      frame = requestAnimationFrame(render)
    }
    frame = requestAnimationFrame(render)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('keydown',down)
      window.removeEventListener('keyup',up)
      window.removeEventListener('blur',clear)
    }
  },[still])
  return <>
    <canvas width="880" height="520" ref={canvas} aria-label="Streamside trail. Camp lies to the left." />
    <p role="status">{near ? 'The notes are still beside the tent.' : 'The high passage opens above the stream. Walk left to the tent with the arrows, WASD or the direction pad.'}</p>
    <TempleTouchControls keysRef={keys} jump={false} />
    <div className="tide-actions">
      {near && <button onClick={onArrive}>Leave the expedition record</button>}
      <button onClick={onRead}>Read epilogue</button>
    </div>
  </>
}

// Hand-drawn end plate. The paper and crystal are separate from the landscape
// so the stationary version can show exactly the same change without motion.
export function Morning({ placed }: {placed:boolean}) {
  return <svg className="tide-morning" viewBox="0 0 800 340" role="img"
    aria-label={placed ? 'The crossing record lies beside the map. The crystal glows in the morning light.' : 'Morning mist lifts from the stream beside the forest camp.'}>
    <defs>
      <linearGradient id="dawn" x2="0" y2="1"><stop stopColor="#789da4"/><stop offset=".45" stopColor="#ffdf9f"/><stop offset="1" stopColor="#aec59d"/></linearGradient>
      <linearGradient id="flow" x2=".3" y2="1"><stop stopColor="#fff2bc"/><stop offset="1" stopColor="#488b8a"/></linearGradient>
      <radialGradient id="glow"><stop stopColor="#c1fff2"/><stop offset="1" stopColor="#78ffe1" stopOpacity="0"/></radialGradient>
      <path id="fir" d="M-3 0L-2-30 -34-22 -14-48 -28-43 -10-70 -20-64 0-115 18-64 9-70 28-43 14-48 34-22 2-30 3 0Z"/>
    </defs>
    <path fill="url(#dawn)" d="M0 0H800V340H0Z"/>
    <circle cx="465" cy="99" r="67" fill="#ffeabb" opacity=".32"/><circle cx="465" cy="99" r="39" fill="#fff5ce"/>
    <path fill="#879c89" d="M0 40L210 92 285 73 438 144 600 78 710 111 800 62V240H0Z"/>
    {[0,1,2].map(layer => <g key={layer} fill={['#738f7b','#476f62','#254e45'][layer]}>
      {Array.from({length:41},(_,i) => {
        const x = i*20
        const size = (.16 + Math.abs(x-465)/620 + .18*Math.sin(i*23+layer))*(1+layer*.55)
        return <use key={i} href="#fir" transform={`translate(${x} ${169+layer*22}) scale(${size})`} />
      })}
      <path d={`M0 ${136+layer*16} Q440 ${184+layer*20} 800 ${129+layer*25} V340H0Z`}/>
    </g>)}
    <path fill="url(#flow)" d="M461 159Q600 171 465 201T660 240Q802 271 477 340H240Q619 260 484 250T430 195Q565 166 448 159Z"/>
    <g stroke="#ffe8ac" opacity=".75">{Array.from({length:34},(_,i) => <path key={i} d={`M${464+37*Math.sin(i*.95)+(i>17?90:0)} ${169+i*3.3}h${9+i%6*4}`}/>)}</g>
    <path fill="#415b3e" d="M0 180Q338 192 491 268L320 340H0Z"/>
    <path fill="#bf8145" d="M71 238L176 103 282 120 370 238 205 255Z"/>
    <path fill="#ffce7b" d="M71 238L176 103 230 241Z"/><path fill="#433526" d="M112 238L176 117 197 240Z"/>
    <path stroke="#f9d38e" strokeWidth="3" fill="none" d="M35 260L176 103 275 266M176 103L282 120 393 257"/>
    <g fill="#122f2b"><use href="#fir" transform="translate(23 304) scale(3.6)"/><use href="#fir" transform="translate(783 300) scale(3.1)"/></g>
    <path fill="#452f24" d="M260 340L356 266 800 248V340Z"/>
    <path fill="#ccad73" d="M345 323L423 273 569 278 517 335Z"/>
    <path stroke="#597969" strokeWidth="4" fill="none" d="M499 278q-74 15-37 23t-38 27"/>
    {placed && <g transform="rotate(-6 621 293)"><rect x="567" y="264" width="111" height="60" rx="2" fill="#f9dfa8"/>
      {[0,1,2].map(i => <g key={i} transform={`translate(583 ${279+i*15})`}><circle r="5" fill="#a34d31"/><path stroke="#92603d" strokeWidth="2" d="M14 0H75"/></g>)}</g>}
    {placed && <circle className="tide-pulse" cx="709" cy="285" r="55" fill="url(#glow)"/>}
    <path fill="#8fe6dd" stroke="#effff9" strokeWidth="2" d="M690 289L701 264 720 274 724 295 700 306Z"/>
    <path fill="#238580" d="M701 265L708 289 700 305 691 289Z"/>
  </svg>
}
