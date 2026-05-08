import { NextRequest, NextResponse } from 'next/server'
import { geocodeerAdres } from '@/lib/geocode'

export async function GET(request: NextRequest) {
  const adres = request.nextUrl.searchParams.get('adres')
  if (!adres) {
    return NextResponse.json({ error: 'Adres is verplicht' }, { status: 400 })
  }

  try {
    const result = await geocodeerAdres(adres)
    return NextResponse.json(result)
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Geocoding mislukt'
    const status = message.includes('niet gevonden') ? 404
      : message.includes('ondersteunde') ? 422
      : 500
    return NextResponse.json({ error: message }, { status })
  }
}
