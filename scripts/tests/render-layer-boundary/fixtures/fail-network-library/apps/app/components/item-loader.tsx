import axios from "axios"

export function ItemLoader() {
  return <button onClick={() => axios.get("/api/v1/items")}>Load</button>
}
