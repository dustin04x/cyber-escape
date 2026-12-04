export const WIDTH: number
export const HEIGHT: number
export const PALETTES: Record<'paper' | 'help' | 'harm', Record<string, string>>
export function draw(palette: Record<string, string>): string
