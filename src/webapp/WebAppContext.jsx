import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { ownerSupabase } from '../lib/ownerSupabase'
import { isSameIstDay } from './helpers'

const WebAppContext = createContext(null)

export function useWebApp() {
  const ctx = useContext(WebAppContext)
  if (!ctx) throw new Error('useWebApp must be used inside WebAppProvider')
  return ctx
}

export function WebAppProvider({ children }) {
  const [session, setSession] = useState(null)
  const [authReady, setAuthReady] = useState(false)
  const [shop, setShop] = useState(null)
  const [shopLoading, setShopLoading] = useState(false)
  const [website, setWebsite] = useState(null)
  const [customers, setCustomers] = useState([])
  const [orders, setOrders] = useState([])
  const [categories, setCategories] = useState([])
  const [items, setItems] = useState([])
  const [tables, setTables] = useState([])
  const [reminders, setReminders] = useState([])
  const [blocklist, setBlocklist] = useState([])
  const [toast, setToast] = useState(null)
  const toastTimerRef = useRef(null)

  // Preferences
  const [themePref, setThemePref] = useState(() => {
    try {
      return localStorage.getItem('lustre_web_theme') || 'system'
    } catch {
      return 'system'
    }
  })
  const [animationsOn, setAnimationsOn] = useState(() => {
    try {
      return localStorage.getItem('lustre_web_animations') !== 'off'
    } catch {
      return true
    }
  })

  const resolvedTheme = useMemo(() => {
    if (themePref === 'light' || themePref === 'dark') return themePref
    if (typeof window !== 'undefined' && window.matchMedia) {
      return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
    }
    return 'light'
  }, [themePref])

  const updateTheme = useCallback((next) => {
    setThemePref(next)
    try {
      localStorage.setItem('lustre_web_theme', next)
    } catch {
      // ignore
    }
  }, [])

  const updateAnimations = useCallback((on) => {
    setAnimationsOn(on)
    try {
      localStorage.setItem('lustre_web_animations', on ? 'on' : 'off')
    } catch {
      // ignore
    }
  }, [])

  const showToast = useCallback((message, tone = 'info') => {
    setToast({ message, tone })
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current)
    toastTimerRef.current = setTimeout(() => setToast(null), 3200)
  }, [])

  // Initialize Supabase Auth
  useEffect(() => {
    if (!ownerSupabase) {
      setAuthReady(true)
      return
    }
    let active = true
    ownerSupabase.auth.getSession().then(({ data }) => {
      if (!active) return
      setSession(data.session || null)
      setAuthReady(true)
    })
    const { data: sub } = ownerSupabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession || null)
    })
    return () => {
      active = false
      sub.subscription.unsubscribe()
    }
  }, [])

  const loadOrders = useCallback(async (shopId) => {
    if (!ownerSupabase || !shopId) return
    const { data } = await ownerSupabase
      .from('orders')
      .select('*, order_items(*)')
      .eq('shop_id', shopId)
      .order('created_at', { ascending: false })
      .limit(200)
    if (data) setOrders(data)
  }, [])

  const loadCustomers = useCallback(async (shopId) => {
    if (!ownerSupabase || !shopId) return
    const [custRes, ledgerRes] = await Promise.all([
      ownerSupabase
        .from('customers')
        .select('*')
        .eq('shop_id', shopId)
        .is('deleted_at', null)
        .order('created_at', { ascending: false })
        .limit(1000),
      ownerSupabase
        .from('ledger')
        .select('id, customer_id, points, amount_inr, type, created_at, reverses_id')
        .eq('shop_id', shopId)
        .order('created_at', { ascending: false })
        .limit(3000),
    ])
    const rows = custRes.data || []
    const ledgerRows = ledgerRes.data || []
    const reversedIds = new Set(ledgerRows.map((r) => r.reverses_id).filter(Boolean))
    const stats = new Map()
    for (const l of ledgerRows) {
      if (l.reverses_id || reversedIds.has(l.id)) continue
      const cur = stats.get(l.customer_id) || { points: 0, visits: 0, spend: 0, lastVisit: null }
      cur.points += Number(l.points || 0)
      if (l.type === 'visit' || l.type === 'order_paid') {
        cur.visits += 1
        cur.spend += Number(l.amount_inr || 0)
        if (!cur.lastVisit || l.created_at > cur.lastVisit) cur.lastVisit = l.created_at
      }
      stats.set(l.customer_id, cur)
    }
    const enriched = rows.map((c) => {
      const st = stats.get(c.id) || { points: 0, visits: 0, spend: 0, lastVisit: null }
      return {
        ...c,
        points_balance: typeof c.points_balance === 'number' ? c.points_balance : Math.max(0, st.points),
        visit_count: st.visits,
        total_spend: st.spend,
        last_visit_at: st.lastVisit || c.created_at,
      }
    })
    setCustomers(enriched)
  }, [])

  const loadMenu = useCallback(async (shopId) => {
    if (!ownerSupabase || !shopId) return
    const [catRes, itemRes] = await Promise.all([
      ownerSupabase
        .from('menu_categories')
        .select('*')
        .eq('shop_id', shopId)
        .order('sort_order', { ascending: true }),
      ownerSupabase
        .from('menu_items')
        .select('*')
        .eq('shop_id', shopId)
        .order('sort_order', { ascending: true }),
    ])
    if (catRes.data) setCategories(catRes.data)
    if (itemRes.data) setItems(itemRes.data)
  }, [])

  const loadTables = useCallback(async (shopId) => {
    if (!ownerSupabase || !shopId) return
    const { data } = await ownerSupabase
      .from('shop_tables')
      .select('*')
      .eq('shop_id', shopId)
      .order('sort_order', { ascending: true })
      .order('created_at', { ascending: true })
    if (data) setTables(data)
  }, [])

  const loadOffersData = useCallback(async (shopId) => {
    if (!ownerSupabase || !shopId) return
    const [remRes, blkRes] = await Promise.all([
      ownerSupabase
        .from('shop_reminders')
        .select('*')
        .eq('shop_id', shopId)
        .order('created_at', { ascending: true }),
      ownerSupabase
        .from('offer_blocklist')
        .select('*')
        .eq('shop_id', shopId)
        .order('created_at', { ascending: false }),
    ])
    if (remRes.data) setReminders(remRes.data)
    if (blkRes.data) setBlocklist(blkRes.data)
  }, [])

  const loadShopAndAll = useCallback(async () => {
    if (!ownerSupabase || !session?.user) {
      setShop(null)
      return
    }
    setShopLoading(true)
    try {
      const { data: shops } = await ownerSupabase
        .from('shops')
        .select('*')
        .eq('owner_id', session.user.id)
        .eq('status', 'active')
        .order('created_at', { ascending: true })
        .limit(1)
      const activeShop = shops?.[0] || null
      setShop(activeShop)
      if (!activeShop) return

      const [webRes] = await Promise.all([
        ownerSupabase.from('websites').select('*').eq('shop_id', activeShop.id).limit(1),
        loadOrders(activeShop.id),
        loadCustomers(activeShop.id),
        loadMenu(activeShop.id),
        loadTables(activeShop.id),
        loadOffersData(activeShop.id),
      ])
      setWebsite(webRes.data?.[0] || null)
    } finally {
      setShopLoading(false)
    }
  }, [session?.user, loadOrders, loadCustomers, loadMenu, loadTables, loadOffersData])

  useEffect(() => {
    loadShopAndAll()
  }, [loadShopAndAll])

  // Realtime live orders subscription + 20s poll fallback
  useEffect(() => {
    if (!ownerSupabase || !shop?.id) return
    const channel = ownerSupabase
      .channel(`web-orders-${shop.id}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'orders', filter: `shop_id=eq.${shop.id}` },
        () => loadOrders(shop.id),
      )
      .subscribe()
    const timer = setInterval(() => loadOrders(shop.id), 20000)
    return () => {
      clearInterval(timer)
      ownerSupabase.removeChannel(channel)
    }
  }, [shop?.id, loadOrders])

  const newOrdersCount = useMemo(() => {
    const now = new Date()
    return orders.filter(
      (o) => o.status === 'new' && isSameIstDay(o.created_at, now),
    ).length
  }, [orders])

  const signOut = useCallback(async () => {
    if (!ownerSupabase) return
    await ownerSupabase.auth.signOut()
    setShop(null)
    setOrders([])
    setCustomers([])
    setItems([])
    setCategories([])
    setTables([])
  }, [])

  const value = useMemo(
    () => ({
      session,
      user: session?.user || null,
      authReady,
      shop,
      setShop,
      shopLoading,
      website,
      setWebsite,
      customers,
      orders,
      categories,
      items,
      setItems,
      tables,
      reminders,
      blocklist,
      newOrdersCount,
      themePref,
      resolvedTheme,
      updateTheme,
      animationsOn,
      updateAnimations,
      toast,
      showToast,
      refreshAll: loadShopAndAll,
      refreshOrders: () => shop?.id && loadOrders(shop.id),
      refreshCustomers: () => shop?.id && loadCustomers(shop.id),
      refreshMenu: () => shop?.id && loadMenu(shop.id),
      refreshTables: () => shop?.id && loadTables(shop.id),
      refreshOffers: () => shop?.id && loadOffersData(shop.id),
      signOut,
    }),
    [
      session,
      authReady,
      shop,
      shopLoading,
      website,
      customers,
      orders,
      categories,
      items,
      tables,
      reminders,
      blocklist,
      newOrdersCount,
      themePref,
      resolvedTheme,
      updateTheme,
      animationsOn,
      updateAnimations,
      toast,
      showToast,
      loadShopAndAll,
      loadOrders,
      loadCustomers,
      loadMenu,
      loadTables,
      loadOffersData,
      signOut,
    ],
  )

  return <WebAppContext.Provider value={value}>{children}</WebAppContext.Provider>
}
