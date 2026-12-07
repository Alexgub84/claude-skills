# metrics

GitHub's repository traffic API keeps only the trailing **14 days**. A window
nobody sampled is gone for good, so each sample is appended here as one JSON
line with the date it was taken, and a missed window is recorded as a gap
rather than interpolated.

`traffic.jsonl`, one object per sample:

| Field | Meaning |
| --- | --- |
| `sampled` | the date the sample was taken (the 14-day window ends here) |
| `clones` / `clone_uniques` | `gh api repos/<owner>/<repo>/traffic/clones` |
| `views` / `view_uniques` | `gh api repos/<owner>/<repo>/traffic/views` |
| `referrers` | `gh api repos/<owner>/<repo>/traffic/popular/referrers`, `[]` when the API returns none |
| `note` | what changed in the window, so a step in the numbers has its cause beside it |

Three rules that keep this honest, and they are not optional:

- **Report unique cloners, never clones.** Updates, CI mirrors and the
  author's own checkouts all clone.
- **A clone is an upper bound on installs**, not an install count. A reader
  who installed and a reader who looked and left are the same number here.
  Say "at most N unique cloners in the window".
- **This is per repository, not per skill.** Traffic cannot say which of the
  skills was fetched. The only per-skill signals are each release asset's
  own download count and the hand-off click counts on the site, and both
  measure something different from an install.
