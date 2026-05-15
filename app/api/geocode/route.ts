import { NextRequest, NextResponse } from 'next/server'
import { geocodeAddress } from '@/lib/geocode'

export async function GET(request: NextRequest) {
  const address = request.nextUrl.searchParams.get('address')
  if (!address) {
    return NextResponse.json({ error: 'Address parameter is required' }, { status: 400 })
  }

  try {
    const result = await geocodeAddress(address)
    return NextResponse.json(result)
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Geocoding failed'
    const status  = message.includes('not found') ? 404
      : message.includes('supported')             ? 422
      : 500
    return NextResponse.json({ error: message }, { status })
  }
}
