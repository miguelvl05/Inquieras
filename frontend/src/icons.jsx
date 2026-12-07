const line =
  (d) =>
  ({ className = 'w-5 h-5' }) => (
    <svg
      className={className}
      fill="none"
      viewBox="0 0 24 24"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {(Array.isArray(d) ? d : [d]).map((x, i) => (
        <path key={i} d={x} />
      ))}
    </svg>
  )
export const IconSearch = line(['M21 21l-4.3-4.3', 'M10.5 18a7.5 7.5 0 1 0 0-15 7.5 7.5 0 0 0 0 15z'])
export const IconBag = line(['M6 7h12l1 14H5L6 7z', 'M9 7V6a3 3 0 0 1 6 0v1'])
export const IconUser = line(['M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8z', 'M4 21a8 8 0 0 1 16 0'])
export const IconMenu = line(['M4 7h16', 'M4 12h16', 'M4 17h16'])
export const IconClose = line(['M6 6l12 12', 'M18 6L6 18'])
export const IconPhone = line(
  'M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z',
)
export const IconTruck = line([
  'M3 6h11v10H3z',
  'M14 10h4l3 3v3h-7',
  'M7 19a2 2 0 1 0 0-4 2 2 0 0 0 0 4z',
  'M17 19a2 2 0 1 0 0-4 2 2 0 0 0 0 4z',
])
export const IconShield = line(['M12 3l8 3v6c0 4.5-3.4 8.3-8 9-4.6-.7-8-4.5-8-9V6l8-3z', 'M9 12l2 2 4-4'])
export const IconNeedle = line(['M4 20L18 6', 'M15 4l5 5', 'M7 13c-3 1-4 4-2 6s5 1 6-2'])
export const IconChat = line(['M21 12a8 8 0 0 1-11.6 7.1L4 20l1.1-4.6A8 8 0 1 1 21 12z'])
export const IconFilter = line(['M4 6h16', 'M7 12h10', 'M10 18h4'])
export const IconChevron = line('M9 6l6 6-6 6')
export const IconCheck = line('M5 12l5 5L20 7')
export const IconPin = line([
  'M12 21s7-6.2 7-12a7 7 0 0 0-14 0c0 5.8 7 12 7 12z',
  'M12 11a2 2 0 1 0 0-4 2 2 0 0 0 0 4z',
])
export const IconMail = line(['M3 6h18v12H3z', 'M3 7l9 6 9-6'])
export const IconClock = line(['M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z', 'M12 7v5l3 2'])
export const IconWhatsApp = ({ className = 'w-5 h-5' }) => (
  <svg className={className} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />
  </svg>
)
export const IconInstagram = line([
  'M7 3h10a4 4 0 0 1 4 4v10a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4V7a4 4 0 0 1 4-4z',
  'M12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8z',
  'M17.5 6.5h.01',
])
export const IconFacebook = line('M14 8h3V4h-3a4 4 0 0 0-4 4v3H7v4h3v6h4v-6h3l1-4h-4V8z')
/** Marca: etiqueta colgante de ropa + nombre */
export function Logo({ light = false }) {
  return (
    <span className="flex items-center gap-2.5">
      <svg width="30" height="30" viewBox="0 0 32 32" aria-hidden="true">
        <g transform="rotate(-35 16 16)">
          <path d="M11 7h14a3 3 0 0 1 3 3v12a3 3 0 0 1-3 3H11l-7-9 7-9z" fill="#D6255F" />
          <circle cx="10.5" cy="16" r="2.1" fill={light ? '#3B1232' : '#fff'} />
        </g>
      </svg>
      <span
        className={`font-800 text-[1.4rem] tracking-[-0.03em] leading-none ${light ? 'text-white' : 'text-[#3B1232]'}`}
      >
        inquieras
      </span>
    </span>
  )
}
