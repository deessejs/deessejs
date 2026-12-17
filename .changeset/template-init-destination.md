---
"@deessejs/cli": minor
---

Add an optional destination argument to `deessejs template init`, so `deessejs template init <slug> my-app` and `deessejs template init <slug> .` create the project there. `--dir` keeps working, and passing both with different paths fails before any write.
