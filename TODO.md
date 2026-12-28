# To do

## Next

- [ ] Make the offline browser tests stop a real server; the offline switch is
      unreliable (MEMORY.md)
- [ ] Test offline editing and deleting of loans, debts, goals and subscriptions,
      and two devices changing them
- [ ] Test with a history much larger than 1,100 entries
- [ ] Refuse duplicate category names
- [ ] Ask for each list once per page load (a full reload makes about 22 requests)
- [ ] Make the browser tests run in CI: the job calls a Windows-only script
- [ ] Privacy-friendly usage numbers

## Known limits

| Limit             | Detail                                                                             |
| ----------------- | ---------------------------------------------------------------------------------- |
| First offline use | The app needs about ten seconds online after the first sign-in to save its pages   |
| Detail pages      | A budget, loan, goal or project page opens offline only after one online visit     |
| Request limit     | Counted on each server instance, not across all of them                            |
| Build tools       | Three moderate advisories in `minimatch` and `glob`, used only while building      |
| Month ends        | A schedule on the 29th to 31st moves earlier after a shorter month and stays there |
| Duplicates        | If the reply to a new account, budget or goal is lost, retrying can create two     |
| Deletes           | Accounts, goals, projects and wishlist items deleted elsewhere go at the next load |
| Editing a debt    | A changed amount or type may not change the balance worked out from its history    |
| Two quick edits   | Over a very slow link, a second edit can be refused as older; the app says so      |
| Passwords         | Six characters is the minimum                                                      |
| Text length       | Names and notes have no maximum length                                             |

## Later

Not planned for the next few months.

- [ ] API keys and APIs for external integrations
- [ ] AI integration
- [ ] Organisations: create one, invite people, and they add expenses to it
- [ ] Android and iOS apps with Capacitor
- [ ] Desktop app with Electron
