export type ClassValue = string | number | null | false | undefined | ClassValue[]

/** Tiny classnames joiner — avoids pulling a dependency. */
export function cn(...inputs: ClassValue[]): string {
  const out: string[] = []
  const walk = (v: ClassValue) => {
    if (v === null || v === undefined || v === false || v === '') return
    if (Array.isArray(v)) v.forEach(walk)
    else if (typeof v === 'string' || typeof v === 'number') out.push(String(v))
  }
  inputs.forEach(walk)
  return out.join(' ')
}
