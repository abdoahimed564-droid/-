import { getProfileNameplate } from '../lib/cosmetics';

interface NameplateWrapperProps {
  nameplateId?: string | null;
  className?: string;
  children: React.ReactNode;
}

export function NameplateWrapper({
  nameplateId,
  className = '',
  children,
}: NameplateWrapperProps) {
  const np = getProfileNameplate(nameplateId ?? undefined);
  if (!np) {
    return <div className={className}>{children}</div>;
  }

  return (
    <div
      className={`relative overflow-hidden ${className}`}
      style={{
        backgroundImage: np.gradientStyle,
        boxShadow: `inset 2px 0 0 ${np.accentHex}`,
      }}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-20"
        style={{
          backgroundImage:
            np.pattern === 'grid'
              ? `radial-gradient(${np.accentHex} 1px, transparent 1px)`
              : np.pattern === 'diagonal'
              ? `repeating-linear-gradient(45deg, ${np.accentHex}33 0 2px, transparent 2px 10px)`
              : `radial-gradient(circle at 90% 50%, ${np.accentHex}66, transparent 55%)`,
          backgroundSize: np.pattern === 'grid' ? '12px 12px' : undefined,
        }}
      />
      <div className="relative z-10">{children}</div>
    </div>
  );
}
