// Model and lab marks: inline SVG (raw string, scales with the parent's
// font-size via height="1em") or an image URL (sized explicitly).
// Black-on-transparent images invert in dark mode so they stay visible.
export const ModelMark = ({ mark, svgClass = "", imgClass = "" }) => {
  const isSvg = typeof mark === "string" && mark.trimStart().startsWith("<svg")
  if (isSvg) {
    return (
      <span
        className={`inline-flex text-foreground [&>svg]:block ${svgClass}`}
        dangerouslySetInnerHTML={{ __html: mark }}
      />
    )
  }
  return <img src={mark} alt="" className={`inline-block w-auto dark:invert ${imgClass}`} />
}
