import type { ImgHTMLAttributes } from "react"
import iconUrl from "../../../web/src/app/icon.svg"

type StorybookImageProps = ImgHTMLAttributes<HTMLImageElement>

export default function StorybookImage({ src, ...props }: StorybookImageProps) {
  const resolvedSrc = src === "/icon.svg" ? iconUrl : src
  return <img src={resolvedSrc} {...props} />
}
