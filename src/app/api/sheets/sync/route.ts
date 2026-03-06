import { NextRequest, NextResponse } from 'next/server'
import { createServerSupabaseClient } from '@/lib/supabase/server'

const STATUS_MAP: Record<string, string> = {
  disponivel: 'avail',
  disponível: 'avail',
  reservado: 'reserv',
  reserva: 'reserv',
  vendido: 'sold',
  vendida: 'sold',
  personalizado: 'custom',
}

export async function POST(request: NextRequest) {
  try {
    const { spreadsheetId } = await request.json()
    if (!spreadsheetId) {
      return NextResponse.json({ success: false, error: 'spreadsheetId is required' }, { status: 400 })
    }

    const apiKey = process.env.GOOGLE_SHEETS_API_KEY
    if (!apiKey) {
      return NextResponse.json({ success: false, error: 'Google Sheets API key not configured' }, { status: 500 })
    }

    // Fetch Unidades sheet
    const sheetUrl = `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/Unidades?key=${apiKey}`
    const res = await fetch(sheetUrl)
    if (!res.ok) {
      const text = await res.text()
      return NextResponse.json({ success: false, error: `Google Sheets error: ${text}` }, { status: 400 })
    }

    const data = await res.json()
    const rows: string[][] = data.values || []
    if (rows.length < 2) {
      return NextResponse.json({ success: false, error: 'Sheet has no data rows' }, { status: 400 })
    }

    // First row is header
    const headers = rows[0].map((h: string) => h.toLowerCase().trim())
    const dataRows = rows.slice(1)

    const supabase = createServerSupabaseClient()
    let updated = 0

    for (const row of dataRows) {
      const getCol = (name: string) => {
        const idx = headers.indexOf(name)
        return idx >= 0 && idx < row.length ? row[idx]?.trim() || null : null
      }

      const title = getCol('titulo') || getCol('title')
      const projectName = getCol('projeto') || getCol('project')
      if (!title) continue

      const statusRaw = (getCol('status') || 'disponivel').toLowerCase()
      const status = STATUS_MAP[statusRaw] || 'avail'

      // Find project by name
      let projectId: string | null = null
      if (projectName) {
        const { data: proj } = await supabase
          .from('projects')
          .select('id')
          .ilike('name', projectName)
          .single()
        projectId = proj?.id ?? null
      }

      // Try to find existing hotspot by title + project
      let query = supabase.from('hotspots').select('id').eq('title', title)
      if (projectId) query = query.eq('project_id', projectId)
      const { data: existing } = await query.maybeSingle()

      const updates: Record<string, string | null> = {
        status,
        floor: getCol('andar') || getCol('floor'),
        area: getCol('area'),
        capacity: getCol('capacidade') || getCol('capacity'),
        price: getCol('valor') || getCol('price'),
        view: getCol('vista') || getCol('view'),
        description: getCol('descricao') || getCol('description'),
      }

      if (existing) {
        await supabase
          .from('hotspots')
          .update({ ...updates, updated_at: new Date().toISOString() })
          .eq('id', existing.id)
        updated++
      }
    }

    return NextResponse.json({ success: true, updated })
  } catch (err) {
    console.error('Sheets sync error:', err)
    return NextResponse.json({ success: false, error: 'Internal server error' }, { status: 500 })
  }
}
