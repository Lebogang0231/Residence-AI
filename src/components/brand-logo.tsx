import logo from "@/assets/logo.png";
import { cn } from "@/lib/utils";

export function BrandLogo({ className, size = 40 }: { className?: string; size?: number }) {
  return (
    <img
      src={logo}
      alt="AI Uni Students"
      width={size}
      height={size}
      loading="lazy"
      className={cn("rounded-2xl", className)}
      style={{ width: size, height: size }}
    />
  );
}

export function BrandLockup() {
  return (
    <div className="flex items-center gap-2.5">
      <BrandLogo size={36} />
      <div className="leading-tight">
        <div className="text-sm font-bold tracking-tight">AI Uni Students</div>
        <div className="text-[10px] text-muted-foreground">Smart residence assistant</div>
      </div>
    </div>
  );
}
