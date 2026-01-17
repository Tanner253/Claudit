import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'

// Silence noisy browser extension requests
const IGNORED_PATHS = ['/current-url', '/.identity']

export function middleware(request: NextRequest) {
  if (IGNORED_PATHS.includes(request.nextUrl.pathname)) {
    return NextResponse.json({ ok: true })
  }
  return NextResponse.next()
}

export const config = {
  matcher: ['/current-url', '/.identity'],
}

