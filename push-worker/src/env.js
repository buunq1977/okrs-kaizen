// Kiểm tra secret trước khi gọi: dán nhầm ô thì báo TÊN ô, không bao giờ đưa giá trị vào log.
const isUrl = (v) => /^https?:\/\/[^\s/]+$/.test(v)
const isReadKey = (v) => /^[0-9a-f]{48}$/.test(v)

/** p = 'WS' | 'AH' → { url, anon, key }; sai thì ném lỗi chỉ có tên ô. */
export function sourceEnv(env, p) {
  const get = (k) => String(env[`${p}_${k}`] ?? '').trim()
  const url = get('URL').replace(/\/+$/, ''), anon = get('ANON_KEY'), key = get('READ_KEY')
  const bad = []
  if (!isUrl(url)) bad.push(`${p}_URL không phải địa chỉ web`)
  if (!anon || /^https?:/.test(anon) || isReadKey(anon)) bad.push(`${p}_ANON_KEY không phải khoá công khai`)
  if (!isReadKey(key)) bad.push(`${p}_READ_KEY không phải khoá đọc 48 ký tự`)
  if (bad.length) throw new Error(bad.join('; '))
  return { url, anon, key }
}

/** Khoá ghi số theo đăng ký sang Workspace. null = chưa đặt (phần đó tắt); sai dạng thì ném lỗi chỉ có tên ô. */
export function saveKey(env) {
  const k = String(env.WS_SAVE_KEY ?? '').trim()
  if (!k) return null
  if (!isReadKey(k)) throw new Error('WS_SAVE_KEY không phải khoá ghi 48 ký tự')
  return k
}

/** Bỏ mọi giá trị secret lỡ lọt vào thông báo lỗi. */
export function redact(msg, env) {
  let s = String(msg)
  for (const [k, v] of Object.entries(env)) if (typeof v === 'string' && v.length >= 8 && !k.startsWith('VAPID_PUBLIC') && k !== 'VAPID_SUB') s = s.split(v).join(`[${k}]`)
  return s
}
