const COL_LETTERS = ['A', 'B', 'C', 'D', 'E', 'F']

function hash(str) {
  let h = 0x811c9dc5
  for (let i = 0; i < str.length; i += 1) {
    h ^= str.charCodeAt(i)
    h = Math.imul(h, 0x01000193)
  }
  return h >>> 0
}

const pad = (n) => String(n).padStart(2, '0')

function seatKind(layout, colIndex, cols) {
  if (layout === 'bus') return colIndex === 1 || colIndex === cols ? 'Window' : 'Aisle'
  if (layout === 'train') {
    if (colIndex === 1 || colIndex === cols) return 'Window'
    return 'Aisle'
  }
  if (layout === 'plane') {
    if (colIndex === 1 || colIndex === cols) return 'Window'
    if (colIndex === 3 || colIndex === 4) return 'Aisle'
    return 'Middle'
  }
  return 'Seat'
}

export function buildSeatMap(option, seedId) {
  const { layout, rows, cols, aisleAfter = [], rowLabel = 'letter', price, coach } = option
  const travel = layout === 'bus' || layout === 'train' || layout === 'plane'
  const colKeys = travel
    ? COL_LETTERS.slice(0, cols)
    : Array.from({ length: cols }, (_, i) => i + 1)
  const rowKeys = rowLabel === 'letter'
    ? Array.from({ length: rows }, (_, i) => String.fromCharCode(65 + i))
    : Array.from({ length: rows }, (_, i) => String(i + 1))

  const seats = []
  const grid = rowKeys.map((rowKey, rowIndex) => {
    const cells = []
    colKeys.forEach((colKey, colIndex) => {
      const index = colIndex + 1
      const id = coach
        ? `${coach}-${rowKey}${colKey}`
        : travel
          ? `${rowKey}${colKey}`
          : `${rowKey}-${pad(colKey)}`
      const h = hash(`${seedId}|${option.id}|${id}`)
      const rowHash = hash(`${seedId}|${option.id}|${rowKey}`)
      const cluster = rowHash % 17 === 0 && colIndex < 2
      const sold = cluster || h % 100 < 23
      const extra = travel && rowIndex < 2 ? 300 : 0
      const seat = {
        id,
        label: id,
        row: rowKey,
        col: colKey,
        kind: seatKind(layout, index, cols),
        price: (price || 0) + extra,
        extra,
        status: sold ? 'sold' : 'available',
      }
      seats.push(seat)
      cells.push({ type: 'seat', seat })
      if (aisleAfter.includes(index)) cells.push({ type: 'aisle', key: `aisle-${rowKey}-${index}` })
    })
    return { key: rowKey, label: rowKey, cells }
  })

  return { layout, rows: grid, cols, aisleAfter, seats, coach }
}

export function seatGridStyle(option) {
  const gaps = option.aisleAfter?.length || 0
  const cols = (option.cols || 4) + gaps
  return { gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }
}
