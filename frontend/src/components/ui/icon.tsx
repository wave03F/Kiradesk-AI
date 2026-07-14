import { cn } from "@/lib/utils";

/**
 * Material Symbols Outlined icon.
 * Usage: <Icon name="dashboard" /> or <Icon name="analytics" fill />
 */
export function Icon({
  name,
  fill,
  size = 20,
  weight,
  className,
  style,
}: {
  name: string;
  fill?: boolean;
  size?: number;
  weight?: number;
  className?: string;
  style?: React.CSSProperties;
}) {
  return (
    <span
      aria-hidden
      className={cn("material-symbols-outlined select-none leading-none", fill && "filled", className)}
      style={{
        fontSize: size,
        fontVariationSettings: `'FILL' ${fill ? 1 : 0}, 'wght' ${weight ?? 400}, 'GRAD' 0, 'opsz' ${size}`,
        ...style,
      }}
    >
      {name}
    </span>
  );
}
