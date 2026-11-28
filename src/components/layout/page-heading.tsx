import { Route, MapPin, BusFront, Heart, Settings2 } from "lucide-react";
const icons = {
  route: Route,
  map: MapPin,
  lines: BusFront,
  heart: Heart,
  settings: Settings2,
};
export function PageHeading({
  eyebrow,
  title,
  description,
  icon,
  children,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  icon: keyof typeof icons;
  children?: React.ReactNode;
}) {
  const Icon = icons[icon];
  return (
    <div className="page-heading">
      <div>
        <span className="page-symbol">
          <Icon size={23} strokeWidth={1.7} />
        </span>
        {eyebrow && <p className="eyebrow">{eyebrow}</p>}
        <h1>{title}</h1>
        {description && <p className="muted page-description">{description}</p>}
      </div>
      {children && <div className="page-heading-aside">{children}</div>}
    </div>
  );
}
