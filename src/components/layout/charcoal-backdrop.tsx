import Image from "next/image";

export function CharcoalBackdrop() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden no-print charcoal-grain"
    >
      <div className="absolute inset-0 opacity-[0.06] dark:opacity-[0.11]">
        <Image
          src="/images/bg/charcoal-embers.jpg"
          alt=""
          fill
          priority={false}
          sizes="100vw"
          className="object-cover object-center blur-[2px] scale-105"
        />
      </div>
      {/* Rustic grill & flame watermark silhouette */}
      <svg
        viewBox="0 0 240 240"
        className="absolute -bottom-12 -right-10 h-80 w-80 text-[#c8431f] opacity-[0.05] dark:opacity-[0.08]"
        fill="currentColor"
      >
        <path d="M120 18c14 28 42 48 42 82 0 24-18 44-42 44s-42-20-42-44c0-15 6-30 16-43-1 16 8 27 18 27 11 0 18-13 8-30-6-10-5-22 0-36z" />
        <rect x="28" y="162" width="184" height="10" rx="5" />
        <rect x="44" y="182" width="152" height="8" rx="4" />
        <rect x="64" y="200" width="112" height="8" rx="4" />
      </svg>
    </div>
  );
}
