import Image from "next/image"
import { Avatar, AvatarFallback, AvatarImage } from "@workspace/ui/components/avatar"
import { Bubble, BubbleContent } from "@workspace/ui/components/bubble"
import { Message, MessageAvatar, MessageContent } from "@workspace/ui/components/message"
import type { CliTurn, MessageTurn } from "@/components/marketing/coding-agents-demo-data"

const VERCEL_AVATAR_BASE = "https://vercel.com/api/www/avatar"
const VERCEL_AVATAR_DPL = "dpl_AS99V7XmtTzE4xdb72tYFtNTVV48" as const

function UserAvatar() {
  const handle = "sarah@example.com"
  const src = `${VERCEL_AVATAR_BASE}?s=64&u=${encodeURIComponent(handle)}&dpl=${VERCEL_AVATAR_DPL}`
  return (
    <Avatar className="bg-muted">
      <AvatarImage src={src} alt="" className="rounded-full dark:invert" />
      <AvatarFallback className="bg-muted text-label-12 text-muted-foreground">
        S
      </AvatarFallback>
    </Avatar>
  )
}

function AgentAvatar() {
  return (
    <Avatar className="bg-muted">
      <AvatarFallback className="bg-muted">
        <Image
          src="/logos/codex.svg"
          alt=""
          width={16}
          height={16}
          className="size-4 dark:invert"
          aria-hidden
        />
      </AvatarFallback>
    </Avatar>
  )
}

const BUBBLE_CLASS = "max-w-none"
const BUBBLE_CONTENT_CLASS = "bg-background border-border"

export function ChatMessage({ turn }: { turn: MessageTurn }) {
  const isUser = turn.role === "user"

  return (
    <Message align={isUser ? "end" : "start"}>
      <MessageAvatar>{isUser ? <UserAvatar /> : <AgentAvatar />}</MessageAvatar>
      <MessageContent>
        <Bubble variant="outline" className={BUBBLE_CLASS}>
          <BubbleContent className={BUBBLE_CONTENT_CLASS}>
            <p className="text-copy-13 leading-6 text-foreground">
              {turn.text}
            </p>
          </BubbleContent>
        </Bubble>
      </MessageContent>
    </Message>
  )
}

export function CliCard({ turn }: { turn: CliTurn }) {
  return (
    <div className="overflow-hidden rounded-lg border border-border bg-background">
      <div className="border-b border-border px-4 py-2">
        <p className="text-label-12 tracking-wider text-muted-foreground uppercase">
          CLI &middot; Command
        </p>
      </div>
      <pre className="text-copy-12 overflow-x-auto px-4 py-3 font-mono leading-6 text-foreground">
        <code>$ {turn.command}</code>
      </pre>
      <ul className="flex flex-col gap-1 border-t border-border px-4 py-3 font-mono text-label-12 leading-6">
        {turn.output.map((line) => (
          <li key={line} className="text-emerald-600 dark:text-emerald-400">
            &#10003; {line}
          </li>
        ))}
      </ul>
    </div>
  )
}

