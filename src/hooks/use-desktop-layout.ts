import * as React from "react"

/** Az asztali háromsávos elrendezés feltétele:
 *  nagy (≥ 1024px) ÉS FEKTETETT (landscape) kijelző.
 *  Minden függőleges (portrait) vagy keskeny kijelzőn — telefon,
 *  tablet, keskeny ablak — a függőlegesen rendezett mobilnézetet
 *  használjuk, hogy semmi ne préselődjön keskeny sávokba. */
const QUERY = "(min-width: 1024px) and (orientation: landscape)"

export function useDesktopLayout() {
  const [isDesktop, setIsDesktop] = React.useState<boolean | undefined>(undefined)

  React.useEffect(() => {
    const mql = window.matchMedia(QUERY)
    const onChange = () => setIsDesktop(mql.matches)
    mql.addEventListener("change", onChange)
    setIsDesktop(mql.matches)
    return () => mql.removeEventListener("change", onChange)
  }, [])

  return !!isDesktop
}
