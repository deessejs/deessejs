import {
  listPlaybookSignups,
  recordPlaybookEmailOutcome,
  recordPlaybookSignup,
} from "./persistence.js"

export {
  listPlaybookSignups,
  recordPlaybookEmailOutcome,
  recordPlaybookSignup,
} from "./persistence.js"

export const playbookCapabilities = Object.freeze({
  listPlaybookSignups,
  recordPlaybookEmailOutcome,
  recordPlaybookSignup,
})
