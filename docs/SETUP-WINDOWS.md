# Windows setup

The existing installation uses D:\ToolGuard\app for source and D:\ToolGuard\local for runtime files. Use the existing cluster. Do not bootstrap over it. Start in PowerShell.

```powershell
Set-Location -LiteralPath D:\ToolGuard\app
$env:TEMP = $env:TMP = 'D:\ToolGuard\local\temporary'
$env:PLAYWRIGHT_BROWSERS_PATH = 'D:\ToolGuard\local\cache\pw'
$env:NEXT_TELEMETRY_DISABLED = '1'
npm.cmd run doctor
npm.cmd run dev
```

Visit http://127.0.0.1:3000/ and choose Try Demo or Sign In. For demo only, stop the app and run `npm.cmd run dev:demo`. The PowerShell launcher uses the current project directory. Press Ctrl+C in the launcher console or use `npm.cmd run stop` from a second project console to stop the web and gateway processes. Only application launchers in the current installation watch that stop signal. The isolated browser harness manages its own lifetime. The local database and mail service can remain available. Use `npm.cmd run mail:stop` and `npm.cmd run db:stop` after all users disconnect.

For an optimized local preview, run `npm.cmd run db:start`, `npm.cmd run mail:start`, `npm.cmd run build` and `npm.cmd start`. Use an existing up-to-date build if available. The local server binds to the same loopback ports as development mode.

For a new checkout without dependencies, use an installed supported Node.js release and npm. The tested machine has Node 26 and npm 11. Set the variables above, then run `npm.cmd ci` and `.\node_modules\.bin\playwright.cmd install chromium --only-shell`. The project .npmrc keeps the npm cache under D. Do not run npm ci unnecessarily on the existing installation. Read DATABASE-SETUP.md before any fresh database installation.

The app launcher reads D:\ToolGuard\app\.env privately. Keep existing generated keys, role URLs and database data untouched. Do not copy .env.example over .env. If configuring optional services, edit .env locally with a trusted editor, save and restart the app. No system-wide environment variables or cloud accounts are needed.


## Local model on this installation

The signed CPU runtime and Qwen3 0.6B already exist on D. Starting development, demo or the optimized application checks the model service. Use `npm.cmd run ai:start` to check the runtime separately. The project service is limited to 127.0.0.1 on port 11434. No cloud sign-in, model pull, administrator rights or global environment changes are needed. See [local release notes](LOCAL-RELEASE.md). The stop command closes the web and gateway processes. Ollama can remain available and unloads the active model after the short idle period.

For a fresh Windows session, prefer [the existing build](http://127.0.0.1:3000/demo#AI%20Chat) after the following commands, with the D drive environment set as above.

```powershell
npm.cmd run db:start
npm.cmd run mail:start
npm.cmd start
```

