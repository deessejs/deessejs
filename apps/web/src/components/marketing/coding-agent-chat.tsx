import { ArrowUp, Plus, Image as ImageIcon, Paperclip, Telescope, Globe } from "lucide-react"
import { AnimatePresence, LazyMotion, domAnimation } from "motion/react"
import * as m from "motion/react-m"
import { MessageScroller } from "@shadcn/react/message-scroller"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@workspace/ui/components/dropdown-menu"
import { InputGroup, InputGroupAddon, InputGroupButton, InputGroupTextarea } from "@workspace/ui/components/input-group"
import type { Scenario } from "@/components/marketing/coding-agents-demo-data"
import { ChatMessage, CliCard } from "@/components/marketing/coding-agent-turns"

export function CodingAgentChat({ scenario, reduceMotion }: { scenario: Scenario; reduceMotion: boolean }) {
  return (
      <div
        role="img"
        aria-label={`Chat thread showing the ${scenario.title} scenario.`}
        className="flex h-full flex-col gap-4 p-4 text-copy-13 leading-6 text-foreground lg:p-6"
      >
        <MessageScroller.Provider defaultScrollPosition="end">
          <MessageScroller.Root className="relative flex flex-1 flex-col">
            <MessageScroller.Viewport className="flex flex-1 flex-col overflow-y-auto">
              <MessageScroller.Content className="flex flex-1 flex-col gap-4">
                <LazyMotion features={domAnimation}>
                  <AnimatePresence mode="wait" initial={false}>
                    <m.div
                      key={scenario.id}
                      initial={reduceMotion ? false : { opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={
                        reduceMotion ? { opacity: 1 } : { opacity: 0, y: -4 }
                      }
                      transition={{ duration: 0.25 }}
                      className="flex flex-col gap-4"
                    >
                      {scenario.turns.map((turn) =>
                        turn.kind === "cli" ? (
                          <CliCard key={turn.id} turn={turn} />
                        ) : (
                          <ChatMessage key={turn.id} turn={turn} />
                        )
                      )}
                    </m.div>
                  </AnimatePresence>
                </LazyMotion>
              </MessageScroller.Content>
            </MessageScroller.Viewport>
            <MessageScroller.Button className="absolute bottom-2 left-1/2 z-10 -translate-x-1/2 rounded-full border bg-background px-3 py-1 text-sm font-medium inert:opacity-0">
              Jump to latest
            </MessageScroller.Button>
          </MessageScroller.Root>
        </MessageScroller.Provider>

        <InputGroup className="mt-1 rounded-none border-t border-border bg-background">
          <InputGroupTextarea
            rows={1}
            readOnly
            placeholder="Ask your agent to do anything..."
            aria-label="Type a message to your coding agent (visual demo)"
            tabIndex={-1}
            className="cursor-default"
          />
          <InputGroupAddon align="block-end" className="pt-1">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <InputGroupButton
                  aria-label="Add files"
                  type="button"
                  size="icon-sm"
                  variant="outline"
                  tabIndex={-1}
                  className="pointer-events-none"
                >
                  <Plus aria-hidden />
                </InputGroupButton>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start" side="top" className="w-44">
                <DropdownMenuItem>
                  <Paperclip aria-hidden />
                  Add Photos &amp; Files
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem>
                  <ImageIcon aria-hidden />
                  Create Image
                </DropdownMenuItem>
                <DropdownMenuItem>
                  <Telescope aria-hidden />
                  Deep Research
                </DropdownMenuItem>
                <DropdownMenuItem>
                  <Globe aria-hidden />
                  Web Search
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
            <InputGroupButton
              type="submit"
              variant="default"
              size="icon-sm"
              tabIndex={-1}
              className="pointer-events-none ml-auto opacity-50"
              aria-label="Send message"
            >
              <ArrowUp aria-hidden />
              <span className="sr-only">Send</span>
            </InputGroupButton>
          </InputGroupAddon>
        </InputGroup>
      </div>
  )
}
