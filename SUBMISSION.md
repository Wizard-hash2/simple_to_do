# ATF warm-up submission

- **Application** — [RuralAI Workspace](https://ruralai-workspace.vercel.app)
- **Source** — [Wizard-hash2/simple_to_do](https://github.com/Wizard-hash2/simple_to_do)
- **Documentation** — [README](README.md)
- **Judge access** — Give the judges the dedicated email and password privately, separate from this repository.

## Judge workspace

The dedicated judge account contains fictional examples. Each list should show two open tasks after a fresh login.

| List | Completed | Open |
| --- | --- | --- |
| Clinical Research | Review clinical guidelines | Prepare evaluation criteria · Draft sample clinical scenarios |
| Project Development | Review project requirements | Configure development environment · Test application security |

## Checklist for each release

- Confirm that the public GitHub branch contains the reviewed files and no secrets. Confirm the deployed revision matches.
- Open the production URL on desktop and mobile without signing in to Vercel. Verify HTTPS, security headers, login redirect on a fresh visit and a reload of `/login`.
- Test registration and use two ordinary QA accounts. Check blank fields, duplicate email, an incorrect password, login, refresh, logout and signed-out back navigation.
- Create two lists, switch between them, rename one, cancel deletion and then confirm deletion. Verify the untouched list remains.
- Add, edit, complete, reopen and delete tasks. Verify completed styling and count changes after each operation and refresh.
- Sign in from another browser or device and verify saved data. Check that the other QA account sees none of it, even with a copied or modified URL.
- Run the hosted isolation test in the README. Verify both directions and anonymous restrictions. Verify the QA test records were removed.
- Verify the judge account and both counts in a fresh session. Provide credentials privately. Confirm the judging dates and monitor availability during that period.

## Demo (about two minutes)

**0:00–0:25** Open the HTTPS URL and sign in with the judge account. Show both lists, the open counts and the separated completed tasks.

**0:25–1:05** Create a temporary list called Demo. Rename it Sprint planning. Add “Review requirements” and “Check mobile layout”. Edit the second task, mark it complete and point out the count change. Reopen it.

**1:05–1:35** Refresh, select Sprint planning again and show both saved tasks. Open the same account in a second browser to demonstrate persistence. Use a separate QA session to show the lists remain private.

**1:35–2:00** Delete a demo task, cancel list deletion, then confirm it. Show that the original two lists remain. Sign out and refresh to show the login screen.
