'use client'
import { useState, useEffect } from 'react'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { createClient } from '@/utils/supabase/client'

const BUNDLE_ID = 'bundle'

export default function Nav({ initialLoggedIn = false }) {
  // Start from server-provided cookie presence (no flicker on load)
  const [user, setUser] = useState(initialLoggedIn ? { placeholder: true } : null)
  const [purchases, setPurchases] = useState([])
  const [mobileOpen, setMobileOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  const pathname = usePathname()
  const router = useRouter()
  const supabase = createClient()

  // Fetch full user info + purchases from server endpoint (uses getUser under the hood)
  const refreshAuthState = async () => {
    // Only hit /api/me if a Supabase auth cookie exists. Anonymous visitors
    // and bots have no session, so skip the server call entirely.
    const hasAuth = typeof document !== 'undefined' && document.cookie.split(';').some(c => { const n = c.trim().split('=')[0]; return n.startsWith('sb-') && n.includes('auth-token') })
    if (!hasAuth) { setUser(null); setPurchases([]); return }
    try {
      const res = await fetch('/api/me', { cache: 'no-store', credentials: 'include' })
      if (!res.ok) { setUser(null); setPurchases([]); return }
      const data = await res.json()
      if (data?.user) {
        setUser(data.user)
        setPurchases(data.purchases || [])
      } else {
        setUser(null)
        setPurchases([])
      }
    } catch (e) {
      // leave current state — don't flip Nav to logged-out on network hiccup
    }
  }

  useEffect(() => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event) => {
      if (event === 'SIGNED_OUT') { setUser(null); setPurchases([]) }
      else if (event === 'SIGNED_IN' || event === 'TOKEN_REFRESHED') { refreshAuthState() }
    })
    return () => subscription.unsubscribe()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Re-check on route change so Nav reflects current auth after navigation
  useEffect(() => {
    refreshAuthState()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname])

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 10)
    window.addEventListener('scroll', onScroll)
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  const hasCourses = (purchases || []).length > 0
  const dashboardHref = ((purchases || []).includes(BUNDLE_ID) || (purchases || []).includes('complete')) ? '/family' : '/dashboard'

  const handleSignOut = async () => {
    await supabase.auth.signOut()
    setUser(null)
    setPurchases([])
    window.location.href = '/'
  }

  const links = [
    { href: '/', label: 'Home' },
    { href: '/packages', label: 'Packages' },
    { href: '/about', label: 'About' },
    { href: '/faq', label: 'FAQ' },
    { href: '/contact', label: 'Contact' },
  ]

  return (
    <>
      <div className="bg-navy text-white text-xs py-2 overflow-hidden whitespace-nowrap">
        <div className="flex gap-10 animate-marquee px-4">
          {['\u2713 One-time payment no subscription','7 Packages \u00b7 38 Courses \u00b7 146 Lessons','Real-world safety, wellbeing, and life skills education','Family progress tracking included','\ud83d\udd12 Secure checkout via Stripe'].map((t, i) => (
            <span key={i} className="flex-shrink-0 text-white/70">{t}</span>
          ))}
          {['\u2713 One-time payment no subscription','7 Packages \u00b7 38 Courses \u00b7 146 Lessons','Real-world safety, wellbeing, and life skills education','Family progress tracking included','\ud83d\udd12 Secure checkout via Stripe'].map((t, i) => (
            <span key={"b"+i} className="flex-shrink-0 text-white/70">{t}</span>
          ))}
        </div>
      </div>
      <nav className={"sticky top-0 z-50 nav-glass border-b border-gray-100 transition-shadow duration-200 " + (scrolled ? 'shadow-sm' : '')}>
        <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between">
          <Link href="/"><span style={{fontFamily:'Georgia,"Times New Roman",serif',fontWeight:'bold',fontSize:'1.55rem',letterSpacing:'-0.01em',lineHeight:1}}><span style={{color:'#2B3480'}}>HomeSafe</span><span style={{color:'#E8703A'}}>Education</span></span></Link>
          <div className="hidden md:flex items-center gap-8">
            {links.map(l => (<Link key={l.href} href={l.href} className={"text-sm font-medium transition-colors " + (pathname === l.href ? 'text-teal' : 'text-navy/70 hover:text-navy')}>{l.label}</Link>))}
          </div>
          <div className="hidden md:flex items-center gap-3">
            {user ? (
              <>
                {hasCourses && (
                  <Link
                    href="/library"
                    className="text-sm font-semibold py-2 px-4 rounded-lg text-white transition-opacity hover:opacity-90"
                    style={{ background: '#E8703A' }}
                  >
                    My Courses
                  </Link>
                )}
                <Link href={dashboardHref} className="btn-primary text-sm py-2 px-4">My Dashboard</Link>
                <button onClick={handleSignOut} className="text-sm font-medium text-navy/40 hover:text-navy ml-1">Sign out</button>
              </>
            ) : (
              <>
                <Link href="/example" className="text-sm font-medium text-teal hover:text-teal2 transition-colors">Try a Free Lesson</Link>
                <Link href="/login" className="text-sm font-medium text-navy/70 hover:text-navy">Sign in</Link>
                <Link href="/register" className="btn-primary text-sm py-2 px-4">Get Started</Link>
              </>
            )}
          </div>
          <button className="md:hidden p-2 min-w-[44px] min-h-[44px] flex flex-col items-center justify-center" onClick={() => setMobileOpen(!mobileOpen)}>
            <div className="w-5 h-0.5 bg-navy mb-1" /><div className="w-5 h-0.5 bg-navy mb-1" /><div className="w-5 h-0.5 bg-navy" />
          </button>
        </div>
        {mobileOpen && (
          <div className="md:hidden bg-white border-t border-gray-100 px-6 pb-4">
            {links.map(l => (<Link key={l.href} href={l.href} onClick={() => setMobileOpen(false)} className="block py-3 text-sm font-medium text-navy/70 border-b border-gray-50 last:border-0">{l.label}</Link>))}
            <div className="mt-3 space-y-2">
              {user ? (
                <>
                  <div className="flex gap-3">
                    {hasCourses && (
                      <Link
                        href="/library"
                        className="text-sm font-semibold py-2 flex-1 text-center rounded-lg text-white transition-opacity hover:opacity-90"
                        style={{ background: '#E8703A' }}
                        onClick={() => setMobileOpen(false)}
                      >
                        My Courses
                      </Link>
                    )}
                    <Link href={dashboardHref} className="btn-primary text-sm py-2 flex-1 text-center" onClick={() => setMobileOpen(false)}>My Dashboard</Link>
                  </div>
                  <button onClick={() => { handleSignOut(); setMobileOpen(false) }} className="text-sm text-navy/40 py-2 px-2 w-full text-center">Sign out</button>
                </>
              ) : (
                <>
                  <Link href="/example" className="block text-center text-sm font-semibold text-teal py-2.5 rounded-lg border border-teal/30 bg-teal/5 hover:bg-teal/10 transition-colors" onClick={() => setMobileOpen(false)}>Try a Free Lesson</Link>
                  <div className="flex gap-3">
                    <Link href="/login" className="btn-ghost text-sm py-2 flex-1 text-center" onClick={() => setMobileOpen(false)}>Sign in</Link>
                    <Link href="/register" className="btn-primary text-sm py-2 flex-1 text-center" onClick={() => setMobileOpen(false)}>Get Started</Link>
                  </div>
                </>
              )}
            </div>
          </div>
        )}
      </nav>
      <style jsx>{`
        @keyframes marquee { 0% { transform: translateX(0); } 100% { transform: translateX(-50%); } }
        .animate-marquee { display: inline-flex; animation: marquee 30s linear infinite; }
      `}</style>
    </>
  )
}
