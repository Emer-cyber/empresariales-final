export function BrandLogo({ inverse = false, subtitle = false }) {
  return <span className={`brand-lockup ${inverse ? 'brand-lockup-inverse' : ''}`}>
    <img src={`${import.meta.env.BASE_URL}medisync-mark.svg`} width="46" height="46" alt="" className="brand-mark" />
    <span>
      <span className="brand-wordmark">MediSync</span>
      {subtitle && <span className="brand-subtitle">Gestión clínica integral</span>}
    </span>
  </span>;
}
