export function uid(): string {
  return crypto.randomUUID()
}

export function clamp(val: number, min: number, max: number): number {
  return Math.min(Math.max(val, min), max)
}

export function cleanName(name: string): string {
  return name.replace(/[^a-zA-Z0-9-_]/g, '_').toLowerCase()
}

export function formatCurrency(value: string | number | null): string {
  if (!value) return ''
  const num = typeof value === 'string' ? parseFloat(value.replace(/[^\d.,]/g, '')) : value
  if (isNaN(num)) return String(value)
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  }).format(num)
}

export function cn(...classes: (string | false | null | undefined)[]): string {
  return classes.filter(Boolean).join(' ')
}
