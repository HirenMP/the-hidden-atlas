import assert from 'node:assert/strict'
import { rotateTile, simulateWater } from './src/game/puzzleLogic.ts'
import { BASIN, basinRotations, evaluateBasin, readBasin } from './src/game/sanctuary/basin.ts'

const level = structuredClone(BASIN)
const ports = [{row:0,col:2}, {row:2,col:4}, {row:4,col:3}]
assert.deepEqual([level.rows, level.cols, level.tiles.length], [5,5,25])
assert.deepEqual(level.source, {row:2, col:0})
const movable = level.tiles.filter(cell => !cell.tile.fixed)
assert.deepEqual(movable.map(({row,col,tile}) => [row,col,tile.kind,tile.rotation]), [
  [1,1,'corner',2], [1,2,'corner',0], [2,1,'tee',1], [2,2,'tee',3],
  [2,3,'straight',2], [3,2,'corner',1], [3,3,'corner',3],
])
assert.deepEqual(level.tiles.filter(c => c.tile.fixed && c.tile.kind !== 'empty')
  .map(({row,col,tile}) => [row,col,tile.kind,tile.rotation]), [
  [0,2,'destination',3], [2,0,'source',0], [2,4,'destination',0], [4,3,'destination',1],
])
for (const [index, {row,col,tile}] of level.tiles.entries()) {
  assert.equal(row * 5 + col, index)
  if (tile.fixed) assert.deepEqual(rotateTile(tile), tile)
}
assert.deepEqual(evaluateBasin(level).reached, [false,false,false])
const counts = [0,0,0,0]
const patterns = new Map()
function enumerate(index) {
  if (index < movable.length) {
    const cell = movable[index]
    const before = cell.tile
    for (let turn = 0; turn < 4; turn++) {
      enumerate(index + 1)
      cell.tile = rotateTile(cell.tile)
    }
    assert.deepEqual(cell.tile, before)
    return
  }
  // Independent oracle with literal receiver coordinates and a frozen snapshot.
  const tiles = level.tiles.map(cell => Object.freeze({...cell, tile: Object.freeze(cell.tile)}))
  const snapshot = Object.freeze({...level, tiles: Object.freeze(tiles)})
  const expected = ports.map(destination => simulateWater({...snapshot, destination}).success)
  const result = evaluateBasin(snapshot)
  assert.deepEqual(result.reached, expected)
  assert.equal(result.success, expected.every(Boolean))
  const reached = expected.filter(Boolean).length
  counts[reached]++
  const key = expected.map(Number).join('')
  if (!patterns.has(key)) patterns.set(key, structuredClone(snapshot))
}
enumerate(0)
assert.deepEqual(level, BASIN)
assert.equal(counts.reduce((a,b) => a + b), 16384)
assert.equal(counts[3], 2)
assert.equal(counts[1] + counts[2], 2784)
console.log('PASS exhaustive direct simulation by number of supplied outlets (0–3)', counts)
for (const key of ['100','011','100','011']) {
  const part = patterns.get(key)
  assert.equal(evaluateBasin(part).success, false)
  assert.equal(readBasin({solved:true, rotations:basinRotations(part)}), undefined)
}
const win = patterns.get('111')
const rotations = basinRotations(win)
assert.equal(readBasin({rotations,solved:false}).solved, false)
assert.equal(readBasin({rotations,solved:true}).solved, true)
for (const change of [
  b => b.tiles.pop(), b => b.tiles[0].tile.kind = 'cross', b => b.tiles[1] = b.tiles[2],
  b => b.tiles[2].tile.rotation = 0, b => b.tiles[10].tile.fixed = false,
  b => b.tiles[6].tile.rotation = 4, b => b.tiles[6].tile.id = 'b12',
  b => b.destination.row = 2, b => b.source.col = 1, b => b.cols = 6,
]) {
  const bad = structuredClone(win)
  change(bad)
  assert.equal(evaluateBasin(bad).success, false)
}
for (const bad of [null, [], {}, {...rotations,b00:0}, {...rotations,b11:'1'}, {...rotations,b21:4}]) {
  assert.equal(readBasin({rotations: bad, solved:true}), undefined)
}
console.log('PASS disjoint partial attempts, unreleased solution, fixed/empty cells, invalid geometry and rotations')
