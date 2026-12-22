// Logos with a solid background lose their detail when used as alpha masks.
const opaqueIcons = new Set(['kimi.jpg','amazon.svg','spacexai.svg','tencent-hy.svg','thinking-machines.svg','reflection.svg','xiaomi.svg'])

export function ProviderMark({icon}:{icon:string}) {
  const src = '/model-creators/'+icon
  return <span className="model-mark" aria-hidden="true">
    {opaqueIcons.has(icon)
      ? <img src={src} alt="" width="18" height="18" />
      : <span className="creator-glyph" style={{maskImage:`url(${src})`}} />}
  </span>
}
