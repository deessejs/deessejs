export function FetchButton() {
  return <button onClick={() => fetch("/api/v1/templates")}>Load</button>
}
