# Owner release checklist

This branch is preview-only. Run the release steps only with explicit owner approval.

1. In GitHub, open a pull request with base `main` and compare `defense-polish`. Record the current main commit and active Vercel production deployment as rollback points.
2. On the reviewed commit run `node tests/smoke.test.cjs` and `git diff --check`. On the Vercel preview run Quick Demo in EN and confirm the fictional ₸15,750 checkout and ₸12,672 net payout. Confirm no real integrations or personal data are present.
3. After review and owner approval, merge the PR. Wait for the Vercel production deployment from main to show Ready and verify its commit.
4. In a fresh, signed-out browser confirm the public production URL loads without Vercel authentication. Test [the exact slide link](https://skillbridge-alpha-sooty.vercel.app/?demo=reset&lang=en). Verify the reset parameter is consumed, the UI is English, and no dialog blocks entry. Run Quick Demo through checkout, payout, review and reorder. Confirm the eight-person team can present from a fresh browser.
5. Put this stable URL on slide 182: `https://skillbridge-alpha-sooty.vercel.app/?demo=reset&lang=en`. The explicit parameter resets fictional data in that browser only. Use a disposable demo browser profile. The in-app reset requires confirmation.
6. If verification fails, restore the previously recorded production deployment in Vercel using the project's rollback option. Revert the release PR on main to align the source with the rollback and verify the public URL again. Avoid force pushes. Notify the team and use the evidence deck until the release is checked again.
