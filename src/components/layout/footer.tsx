import Link from "next/link";

export function Footer() {
  return (
    <footer className="border-t bg-secondary/40">
      <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-4 py-8 text-sm text-muted-foreground sm:flex-row">
        <div>
          <p className="font-semibold text-foreground tracking-wide">OROVA</p>
          <p className="text-xs">Good food. Great company.</p>
        </div>
        <div className="flex flex-wrap items-center gap-5 text-xs font-medium">
          <Link href="/" className="hover:text-foreground">
            Discover
          </Link>
          <Link href="/squad" className="hover:text-foreground">
            Squad
          </Link>
          <Link href="/batch" className="hover:text-foreground">
            Batch
          </Link>
          <Link href="/offers" className="hover:text-foreground">
            Offers
          </Link>
          <Link href="/profile" className="hover:text-foreground">
            Profile
          </Link>
        </div>
      </div>
    </footer>
  );
}
