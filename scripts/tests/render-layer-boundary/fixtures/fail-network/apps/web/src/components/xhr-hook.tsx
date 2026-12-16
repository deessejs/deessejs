import { useLoader } from "@/hooks/use-loader"

export function XhrHook() {
  return <p>{useLoader()}</p>
}
