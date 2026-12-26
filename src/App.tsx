import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import type { Session } from '@supabase/supabase-js'
import { Feed } from './components/Feed'
import { SyncBar, useSync } from './components/SyncBar'
import { WORKSPACE_URL } from './lib/config'
import { supabase, supabaseConfigured } from './lib/supabase'
import { Ctx, type AppCtx } from './lib/ctx'
import { errMsg, getSettings } from './lib/db'
import { today } from './lib/dates'
import type { Settings } from './lib/types'
import Login, { NewPassword } from './Login'
import Week from './screens/Week'
import Long from './screens/Long'
import Vision from './screens/Vision'
import Income from './screens/Income'
import Projects from './screens/Projects'
import Dashboard from './screens/Dashboard'
import Tree from './screens/Tree'
import History from './screens/History'
import { srcSignOutAll } from './lib/affData'
import { clearPadDraft, useNotePad } from './lib/notePad'
import { useStaff } from './lib/srcRole'
import Day from './screens/Day'
import Notes from './screens/Notes'
import SettingsScreen from './screens/SettingsScreen'
import Guide from './screens/Guide'

type Screen = 'dash' | 'today' | 'plan' | 'notes' | 'week' | 'month' | 'quarter' | 'year' | 'kickoff' | 'vision' | 'income' | 'projects' | 'tree' | 'history' | 'guide' | 'settings'
const SCREENS: { id: Screen; label: string }[] = [
  { id: 'dash', label: 'Tổng quan' },
  { id: 'today', label: 'Hôm nay' },
  { id: 'notes', label: 'Ghi chú' },
  { id: 'week', label: 'Tuần' },
  { id: 'month', label: 'Tháng' },
  { id: 'quarter', label: 'Quý' },
  { id: 'year', label: 'Năm' },
]
const MORE: { id: Screen; label: string }[] = [
  { id: 'vision', label: 'Tầm nhìn' },
  { id: 'kickoff', label: 'Kỳ khởi động' },
  { id: 'projects', label: 'Sổ dự án' },
  { id: 'income', label: 'Mô hình thu nhập' },
  { id: 'tree', label: 'Cây liên kết' },
  { id: 'history', label: 'Lịch sử Kaizen' },
  { id: 'guide', label: 'Hướng dẫn' },
  { id: 'settings', label: 'Cài đặt' },
]

export default function App() {
  const [session, setSession] = useState<Session | null>(null)
  const [ready, setReady] = useState(!supabaseConfigured)
  const [recovery, setRecovery] = useState(false)

  useEffect(() => {
    if (!supabase) return
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session)
      setReady(true)
    })
    const { data } = supabase.auth.onAuthStateChange((event, s) => {
      setSession(s)
      if (event === 'PASSWORD_RECOVERY') setRecovery(true)
    })
    return () => data.subscription.unsubscribe()
  }, [])

  return (
    <div className="shell">
      {!supabaseConfigured ? (
        <Frame>
          <p className="todo">
            App chưa có địa chỉ Supabase. Thêm secret <code>VITE_SUPABASE_URL</code> và <code>VITE_SUPABASE_ANON_KEY</code> trong GitHub rồi chạy lại workflow deploy.
          </p>
        </Frame>
      ) : !ready ? (
        <Frame>
          <p className="note">Đang mở…</p>
        </Frame>
      ) : recovery && session ? (
        <Frame>
          <NewPassword onDone={() => setRecovery(false)} />
        </Frame>
      ) : !session ? (
        <Frame sub="Chưa đăng nhập">
          <Login />
        </Frame>
      ) : (
        <Main session={session} />
      )}
    </div>
  )
}

function Frame({ children, sub }: { children: ReactNode; sub?: string }) {
  return (
    <>
      <header className="top">
        <div className="brand">
          OKRs · Kaizen<small>{sub}</small>
        </div>
      </header>
      <main>{children}</main>
    </>
  )
}

/** Ngày ≤ hôm nay → trang Hôm nay; từ ngày mai → trang lập kế hoạch (không có tab riêng, tab Hôm nay sáng). */
const dayScreen = (d: string): Screen => (d > today() ? 'plan' : 'today')

function Main({ session }: { session: Session }) {
  const uid = session.user.id
  // Bấm thông báo nhắc giờ → mở thẳng màn hình (?go=today|week|month|quarter|year|kickoff), hoặc Sổ ghi chú ở Workspace / Ads Hub (?go=notes), rồi xoá tham số khỏi địa chỉ
  const [screen, setScreen] = useState<Screen>(() => {
    const g = new URLSearchParams(window.location.search).get('go')
    if (g) window.history.replaceState(null, '', window.location.pathname + window.location.hash)
    return g === 'week' || g === 'month' || g === 'quarter' || g === 'year' || g === 'kickoff' || g === 'notes' ? g : 'today'
  })
  const [date, setDate] = useState(today())
  const [settings, setSettings] = useState<Settings | null>(null)
  const [msg, setMsg] = useState('')

  const timer = useRef<number | undefined>(undefined)
  const toast = useCallback((m: string) => {
    setMsg(m)
    window.clearTimeout(timer.current)
    timer.current = window.setTimeout(() => setMsg(''), 5000)
  }, [])

  const [loadErr, setLoadErr] = useState('')
  const [attempt, setAttempt] = useState(0)
  useEffect(() => {
    setLoadErr('')
    getSettings(uid)
      .then(setSettings)
      .catch((e) => setLoadErr(errMsg(e)))
  }, [uid, attempt])

  const go = useCallback((s: string, d?: string) => {
    setScreen((s === 'day' || s === 'today' || s === 'plan' ? dayScreen(d ?? today()) : s) as Screen)
    if (d) setDate(d)
    window.scrollTo(0, 0)
  }, [])

  const padRef = useNotePad(uid, screen !== 'notes', () => go('notes'))
  const syncer = useSync()
  const staff = useStaff()
  const label = (s: { id: Screen; label: string }) => (staff && s.id === 'income' ? 'Kết nối nguồn số' : s.label)
  const sync = syncer.tick
  const ctx = useMemo<AppCtx | null>(() => (settings ? { uid, settings, setSettings, toast, go, sync } : null), [uid, settings, toast, go, sync])

  /** Đổi ngày ở trang Ngày: tự chuyển trang Hôm nay ↔ lập kế hoạch theo ngày đích. */
  const setDayDate = useCallback((d: string) => {
    setDate(d)
    setScreen(dayScreen(d))
    window.scrollTo(0, 0)
  }, [])

  // Menu "Thêm": bấm để mở / đóng; bấm ra ngoài hoặc Esc thì đóng
  const [moreOpen, setMoreOpen] = useState(false)
  const moreRef = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!moreOpen) return
    const down = (e: PointerEvent) => {
      if (moreRef.current && !moreRef.current.contains(e.target as Node)) setMoreOpen(false)
    }
    const key = (e: KeyboardEvent) => e.key === 'Escape' && setMoreOpen(false)
    document.addEventListener('pointerdown', down)
    document.addEventListener('keydown', key)
    return () => {
      document.removeEventListener('pointerdown', down)
      document.removeEventListener('keydown', key)
    }
  }, [moreOpen])
  // Chiều cao header để thanh tab dính ngay dưới nó
  useEffect(() => {
    const el = document.querySelector('header.top') as HTMLElement | null
    if (!el) return
    const f = () => document.documentElement.style.setProperty('--top-h', el.offsetHeight + 'px')
    f()
    const ro = new ResizeObserver(f)
    ro.observe(el)
    return () => ro.disconnect()
  }, [])
  function open(s: Screen) {
    setScreen(s)
    setDate(today())
    setMoreOpen(false)
  }

  return (
    <>
      <header className="top">
        <div className="brand">
          OKRs · Kaizen<small>{session.user.email}</small>
        </div>
        <div className="acct">
          <span ref={padRef} className="pad-slot" />
          <a className="acct-b" href={WORKSPACE_URL} title="Về trang Workspace (Research, Ads-Hub)">
            ← Workspace
          </a>
          <button className="acct-b" onClick={() => { clearPadDraft(); srcSignOutAll().then(() => supabase?.auth.signOut()) }}>
            Đăng xuất
          </button>
        </div>
        <nav aria-label="Màn hình">
          {SCREENS.map((s) => (
            <button key={s.id} aria-pressed={s.id === screen || (s.id === 'today' && screen === 'plan')} onClick={() => open(s.id)}>
              {s.label}
            </button>
          ))}
          <div className="more" ref={moreRef}>
            <button className="more-b" aria-haspopup="menu" aria-expanded={moreOpen} aria-pressed={MORE.some((m) => m.id === screen)} onClick={() => setMoreOpen((o) => !o)}>
              {MORE.filter((m) => m.id === screen).map(label)[0] ?? 'Thêm'} {moreOpen ? '▴' : '▾'}
            </button>
            {moreOpen && (
              <div className="more-m" role="menu">
                {MORE.map((s) => (
                  <button key={s.id} role="menuitem" aria-pressed={s.id === screen} onClick={() => open(s.id)}>
                    {label(s)}
                  </button>
                ))}
              </div>
            )}
          </div>
        </nav>
      </header>
      <main className={screen === 'projects' || screen === 'income' ? 'scr-' + screen : 'thm scr-' + screen}>
        {loadErr ? (
          <SetupError msg={loadErr} retry={() => setAttempt((n) => n + 1)} />
        ) : !ctx ? (
          <p className="note">Đang tải cài đặt…</p>
        ) : (
          <Ctx.Provider value={ctx}>
            {screen !== 'notes' && <SyncBar s={syncer} />}
            {screen === 'today' && date === today() && <Feed compact />}
            {screen === 'today' && <Day key={'d' + date} date={date} setDate={setDayDate} mode="today" />}
            {screen === 'plan' && <Day key={'p' + date} date={date} setDate={setDayDate} mode="plan" />}
            {screen === 'notes' && <Notes />}
            {screen === 'week' && <Week key={'w' + date} date={date} setDate={setDate} />}
            {screen === 'dash' && <Dashboard />}
            {screen === 'month' && <Long kind="month" date={date} setDate={setDate} />}
            {screen === 'quarter' && <Long kind="quarter" date={date} setDate={setDate} />}
            {screen === 'year' && <Long kind="year" date={date} setDate={setDate} />}
            {screen === 'kickoff' && <Long kind="kickoff" date={date} setDate={setDate} />}
            {screen === 'vision' && <Vision />}
            {screen === 'income' && <Income />}
            {screen === 'projects' && <Projects />}
            {screen === 'tree' && <Tree />}
            {screen === 'history' && <History />}
            {screen === 'guide' && <Guide />}
            {screen === 'settings' && <SettingsScreen />}
          </Ctx.Provider>
        )}
      </main>
      {msg && (
        <div className="toast" role="status">
          {msg}
        </div>
      )}
    </>
  )
}

function SetupError({ msg, retry }: { msg: string; retry: () => void }) {
  const missingTable = /schema cache|does not exist|relation|PGRST205|42P01/i.test(msg)
  const missingColumn = /column .*current|PGRST204/i.test(msg)
  const noGrant = /permission denied for table/i.test(msg)
  return (
    <div className="setup-err">
      <h1>Chưa kết nối được dữ liệu</h1>
      {missingTable ? (
        <p>
          Supabase chưa có bảng của app. Vào Supabase → <b>SQL Editor → New query</b>, dán và chạy lần lượt <code>supabase/migrations/001_init.sql</code> rồi{' '}
          <code>002_goal_current.sql</code>, <code>003_grants.sql</code>, <code>004_okr_kaizen_v2.sql</code>, <code>005_v3_day.sql</code>, <code>006_week.sql</code>, <code>007_long_periods.sql</code>, <code>008_affiliate_plan.sql</code>, <code>009_aff_projects.sql</code>, <code>010_aff_search_tally.sql</code>, <code>011_aff_okr_link.sql</code>, <code>012_okr_lock_morning.sql</code>, <code>013_aff_model_rework.sql</code>, <code>014_aff_reopen_v1.sql</code>, <code>015_aff_reject_labels.sql</code>, <code>016_push_reminders.sql</code>, <code>017_feed_state.sql</code>, <code>018_aff_metrics_more.sql</code>, <code>019_push_numbers.sql</code>, <code>020_restore_backup.sql</code>, <code>021_year_split.sql</code>, <code>022_notes.sql</code> trong repo, sau đó bấm Thử lại.
        </p>
      ) : noGrant ? (
        <p>
          Bảng đã có nhưng chưa cấp quyền. Chạy <code>supabase/migrations/003_grants.sql</code> trong Supabase SQL Editor rồi bấm Thử lại.
        </p>
      ) : missingColumn ? (
        <p>
          Thiếu cột mới. Chạy <code>supabase/migrations/002_goal_current.sql</code> trong Supabase SQL Editor rồi bấm Thử lại.
        </p>
      ) : (
        <p>Gửi nguyên văn thông báo bên dưới cho người hỗ trợ.</p>
      )}
      <pre>{msg}</pre>
      <button className="btn primary" onClick={retry}>
        Thử lại
      </button>
    </div>
  )
}
