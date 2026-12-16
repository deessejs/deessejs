import Link from "next/link"
import { usePathname } from "next/navigation"

export function NavLink() {
  const pathname = usePathname()
  return <Link href="/home">{pathname}</Link>
}
