import { useEffect, useRef } from 'react'

/* Bấm một dòng ở bản tin → mở màn hình rồi cuộn tới đúng KR / KA. Màn hình tải dữ liệu xong mới có phần tử, nên chờ tối đa 8 giây. */
let wanted: string | null = null
let timer: number | undefined
const EVT = 'okr-focus'

export function focusOn(id: string) {
  wanted = id
  window.clearInterval(timer)
  window.dispatchEvent(new Event(EVT))
  const from = Date.now()
  timer = window.setInterval(() => {
    const el = document.getElementById(id)
    if (!el) {
      if (Date.now() - from > 8000) stop()
      return
    }
    stop()
    el.setAttribute('data-hit', '') // không dùng class: React ghi đè class khi màu KR đổi
    // Thẻ cao hơn màn hình (điện thoại) thì hiện từ đầu thẻ để thấy tên KR
    const show = () => el.scrollIntoView({ block: el.offsetHeight > window.innerHeight * 0.7 ? 'start' : 'center' })
    show()
    window.setTimeout(show, 700) // phần phía trên có thể tải xong muộn và đẩy trang xuống
    window.setTimeout(() => el.removeAttribute('data-hit'), 3500)
  }, 150)
}
function stop() {
  window.clearInterval(timer)
  wanted = null
}

/** Màn có 2 tab: đang chờ cuộn tới KR / KA thì mở tab OKR. */
export function useFocusTab(openOkr: () => void) {
  const f = useRef(openOkr)
  useEffect(() => {
    f.current = openOkr
  })
  useEffect(() => {
    const h = () => wanted && f.current()
    h()
    window.addEventListener(EVT, h)
    return () => window.removeEventListener(EVT, h)
  }, [])
}
