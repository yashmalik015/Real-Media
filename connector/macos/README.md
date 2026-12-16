# Assets Weber Creative Connector (macOS Companion)

Lightweight local companion allowing **Assets Weber Creative Workspace** (`/creative-workspace`) to detect, launch, automate (via Blackmagic's official `DaVinciResolveScript` API), and optionally capture/interact with your locally installed **Blackmagic Design DaVinci Resolve** running on your own computer.

## Quick Start on macOS

1. Ensure DaVinci Resolve is installed in `/Applications/DaVinci Resolve/DaVinci Resolve.app`.
2. Start the connector locally (binds strictly to `127.0.0.1:4848`):
   ```bash
   chmod +x connector/macos/start-connector.sh
   ./connector/macos/start-connector.sh
   ```
3. Open `/creative-workspace` on Assets Weber while logged into your account and click **Pair Local Mac**.
   - Alternatively, generate a pairing code (`AWP-XXXXXX`) in `/creative-workspace` and run:
     ```bash
     python3 connector/macos/aw_connector.py --pair AWP-XXXXXX --server https://assetsweber.com
     ```

## Optional Permissions & Scripting Notes

- **Screen Recording (Optional Display Bridge):** Grant Screen Recording to your Terminal app in **System Settings > Privacy & Security > Screen Recording** if you want the connector to stream the live DaVinci Resolve window inside the browser stage.
- **Accessibility (Optional Input Bridge):** Grant Accessibility to your Terminal app in **System Settings > Privacy & Security > Accessibility** if you want mouse/keyboard actions in the browser stage forwarded to DaVinci Resolve.
- **External Scripting API:** In **DaVinci Resolve Studio**, set `Preferences > System > General > External scripting using = Local` so `DaVinciResolveScript` can inspect projects, import media, build timelines, and configure Deliver render jobs. Free edition installations still work with **Launch / Focus Native Window Mode**.
