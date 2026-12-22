import Link from "next/link"

export default function StorefrontFooter() {
  return (
    <footer className="bg-[#162326] text-white/80 py-16 mt-20">
      <div className="max-w-7xl mx-auto px-6 grid grid-cols-1 md:grid-cols-4 gap-10">
        <div className="md:col-span-2 space-y-3">
          <p className="font-seasons text-3xl text-white">Coralis</p>
          <p className="text-xs uppercase tracking-[0.25em] text-[#D98A82]">
            Sea it, be it
          </p>
          <p className="text-sm text-white/60 max-w-sm leading-relaxed pt-2">
            Small-batch resort wear and swimwear designed for quiet coastal luxury, crafted with regenerated ocean nylons and European flax linen.
          </p>
        </div>

        <div className="space-y-3">
          <p className="text-xs uppercase tracking-[0.2em] text-white/50">Explore</p>
          <ul className="space-y-2 text-sm">
            <li>
              <Link href="/home" className="hover:text-white transition-colors">
                Ocean Experience
              </Link>
            </li>
            <li>
              <Link href="/store" className="hover:text-white transition-colors">
                Shop Collection
              </Link>
            </li>
            <li>
              <Link href="/about" className="hover:text-white transition-colors">
                Our Story
              </Link>
            </li>
          </ul>
        </div>

        <div className="space-y-3">
          <p className="text-xs uppercase tracking-[0.2em] text-white/50">Atelier</p>
          <ul className="space-y-2 text-sm">
            <li>
              <Link href="/admin" className="hover:text-[#D98A82] transition-colors">
                Admin Inventory Portal
              </Link>
            </li>
            <li className="text-white/50 text-xs pt-2">
              Complimentary shipping on orders above ₹5,000
            </li>
          </ul>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-6 pt-10 mt-10 border-t border-white/10 flex flex-col sm:flex-row justify-between items-center gap-4 text-xs text-white/40">
        <p>© {new Date().getFullYear()} Coralis By KM. All rights reserved.</p>
        <p>Crafted with coastal serenity</p>
      </div>
    </footer>
  )
}
