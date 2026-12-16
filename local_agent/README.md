# AW Local Agent (Desktop Companion)

Runs locally on the user's computer (`127.0.0.1:4949`), detects creative applications (Blender, DaVinci Resolve, Premiere Pro, After Effects, Houdini), manages project folders under `~/AW_Creative_Projects/`, and executes approved adapter operations.

## Commands
- Inspect detected creative software:
  `python3 local_agent/aw_local_agent.py --inspect`
- Start local companion for `/creative-workspace`:
  `chmod +x local_agent/start-agent.sh && ./local_agent/start-agent.sh`
- Test Phase 3 Blender architectural scene generation & render:
  `python3 local_agent/aw_local_agent.py --test-blender-scene Indian_Commercial_Building`
