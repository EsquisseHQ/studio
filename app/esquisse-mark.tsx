// The tile takes the accent, while downloaded brand assets keep their original color.
export function EsquisseMark({className}:{className:string}) {
  return <span className={className+' esquisse-mark'} aria-hidden="true">
    <img src="/esquisse-logo.png" alt=""/>
  </span>
}
