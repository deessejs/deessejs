---
"@deessejs/cli": major
---

**Breaking:** `deessejs template init` no longer accepts `--dir`. Pass the target folder as the second argument instead. Passing `--dir` now fails with an unknown-option error.

Migrate scripts:

```bash
# Before
deessejs template init <slug> --dir ./apps/web
# After
deessejs template init <slug> ./apps/web
```

`deessejs template init <slug> my-app` and `deessejs template init <slug> .` create the project in the given folder. Without a destination, the project goes to `./<template-name>` as before. `--ref` is unchanged. Existing non-empty targets are still never overwritten.
