import { useItems } from "@/hooks/use-items"

export function ItemList() {
  return <ul>{useItems().length}</ul>
}
