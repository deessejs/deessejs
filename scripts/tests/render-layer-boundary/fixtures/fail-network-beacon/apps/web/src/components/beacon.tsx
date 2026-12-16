export function Beacon() {
  return <button onClick={() => navigator.sendBeacon("/api/v1/track", "")}>Track</button>
}
