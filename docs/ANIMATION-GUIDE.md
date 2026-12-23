# Interaction and motion guide

Keep charcoal, soft white and mint tokens in apps/web/app/styles.css. Mobile rules are in responsive.css. Inter Variable is served locally. The shell layers translucent blurred panels over two custom SVGs. Opaque panels are available in Appearance.

| Interaction | Implementation | Check |
| --- | --- | --- |
| Toggle squash | Ui.Toggle and .toggle span | Press, release and simulate failed saves |
| Hold to confirm | Ui.Hold with a 1.2 second timer | Release, leave, cancel, Escape or blur before commitment. Keyboard opens a confirmation dialog. The gateway authorizes independently. |
| Magnetic action | Ui.Magnetic | Mouse movement stays within 2.5 px per axis. No approval magnetism. |
| Tab glide | Motion layout IDs in Tabs and sidebar | Arrow keys move shared tabs and focus |
| Skeleton handoff | Desk loading shell and Chat placeholders | Delay the response and confirm recovery |
| Button progress | Ui.Submit and upload progress | Confirm disabled states, success and retry |
| Origin-aware menu | Floating UI and popover origins | Flip at a viewport edge, dismiss by Escape |
| Search expand | Ctrl+K and Finder | Check arrow keys and mobile dialog |
| Velocity tilt | Review statistic cards | Mouse-only tilt bounded to two degrees |
| Liquid heart | Chat favorite control | Toggle twice and check Favorites |

The system reduced-motion preference and application preference suppress nonessential transforms. The approval fill communicates hold duration independently from the approval check. No CSS animation authorizes an operation. Use restrained hover transitions and avoid constant glowing effects.

