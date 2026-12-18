import Link from "next/link";

export function Footer() {
  return (
    <footer className="border-t bg-muted/30">
      <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-4 py-6 text-sm text-muted-foreground sm:flex-row">
        <p>CampusCrave — College Food Delivery Prototype</p>
        <div className="flex items-center gap-4">
          <Link href="/restaurants" className="hover:text-foreground">
            Restaurants
          </Link>
          <Link href="/orders" className="hover:text-foreground">
            Order History
          </Link>
          <Link href="/profile" className="hover:text-foreground">
            Profile
          </Link>
        </div>
      </div>
    </footer>
  );
}
