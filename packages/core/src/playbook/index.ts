import {
  listPlaybookSignups,
  recordPlaybookEmailOutcome,
  recordPlaybookSignup,
} from "@/playbook/persistence.js"

export {
  listPlaybookSignups,
  recordPlaybookEmailOutcome,
  recordPlaybookSignup,
} from "@/playbook/persistence.js"

export const playbookCapabilities = Object.freeze({
  listPlaybookSignups,
  recordPlaybookEmailOutcome,
  recordPlaybookSignup,
})
