import type { ArchitectureContent } from "@/lib/content/home";
import { Icon } from "./icon";

// The path a request takes through a system, in order from the interface down.
export function Architecture({ content }: { content: ArchitectureContent }) {
  return <section className="architecture" aria-labelledby="architecture-heading">
    <div className="architecture-heading"><h2 id="architecture-heading">{content.heading}</h2><p>{content.caption}</p></div>
    <ol className="system-layers">{content.layers.map((layer, index) => <li key={layer.name}>
      <Icon name={(["code", "link", "layers", "database", "globe"] as const)[index % 5]}/>
      <span className="layer-name">{layer.name}</span><span className="layer-detail">{layer.detail}</span>
    </li>)}</ol>
  </section>;
}
