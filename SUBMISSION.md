# ATF warm-up submission

- **Application** — [RuralAI Workspace](https://ruralai-workspace.vercel.app)
- **Source** — [Wizard-hash2/simple_to_do](https://github.com/Wizard-hash2/simple_to_do)
- **Documentation** — [README](README.md)
- **Judge access** — Give the judges the dedicated email and password privately, separate from this repository.

## Judge workspace

The dedicated judge account contains fictional examples. Check that each sidebar count matches the unchecked tasks after a fresh login. The account is shared, so the current completion states can change during judging.

| List | Example tasks |
| --- | --- |
| Clinical Research | Review clinical guidelines · Prepare evaluation criteria · Draft sample clinical scenarios |
| Project Development | Review project requirements · Configure development environment · Test application security |

## Checklist for each release

- Confirm that the public GitHub branch contains the reviewed files and no secrets. Confirm the deployed revision matches.
- Open the production URL on desktop and mobile without signing in to Vercel. Verify HTTPS, security headers, login redirect on a fresh visit and a reload of `/login`.
- Test with a real inbox. Verify that an unverified user cannot read or write lists, then open the link and check verification. Use two verified QA accounts. Check blank fields, duplicate email, an incorrect password, login, refresh, logout and signed-out back navigation.
- Test device theme detection, the light and dark toggle, and persistence after reload.
- Create two lists, switch between them, rename one, cancel deletion and then confirm deletion. Verify the untouched list remains.
- Add, edit, complete, reopen and delete tasks. Verify completed styling and count changes after each operation and refresh.
- Sign in from another browser or device and verify saved data. Check that the other QA account sees none of it, even with a copied or modified URL.
- Run the hosted isolation test in the README. Verify both directions and anonymous restrictions. Verify the QA test records were removed.
- Verify that the judge signs in without an inbox prompt and check both counts in a fresh session. Provide credentials privately. Confirm the judging dates and monitor availability during that period.

## Demo (about two minutes)

[Read the timed narration](DEMO.md). The local recording uses fictional data and Firebase emulators. It shows registration and verification, login, list and task edits, completion and reopening, open counts, dark mode, refresh, mobile navigation and sign-out. The email action takes place off screen so verification codes and inbox contents remain private.
