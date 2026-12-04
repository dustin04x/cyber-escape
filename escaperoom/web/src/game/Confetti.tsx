// A short burst for the bloom. Positions come from the index, so rendering stays pure.
const COLOURS = ['sun', 'coral', 'sky', 'mint', 'grape', 'pink']

export function Confetti() {
  return (
    <div className="confetti" aria-hidden="true">
      {Array.from({ length: 42 }, (_, i) => {
        const angle = (i * 137.5 * Math.PI) / 180
        const reach = 90 + ((i * 53) % 170)
        const style = {
          '--x': `${Math.round(Math.cos(angle) * reach)}px`,
          '--y': `${Math.round(Math.sin(angle) * reach - 110)}px`,
          animationDelay: `${(i % 6) * 0.03}s`,
        }
        return <i key={i} className={`colour-${COLOURS[i % COLOURS.length]}`} style={style as React.CSSProperties} />
      })}
    </div>
  )
}
