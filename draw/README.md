# SimpleDraw

A drawing game for two, at https://evgiz0r.github.io/draw/. Each player draws one half of a picture without seeing the
other half. When both press "I'm finished", the picture opens. Players swap sides every round.

- `settings.json`: title, words, colours, brush sizes. An open game applies a change on the spot, no reload.
- `index.html`: the whole game. An open game reloads itself between strokes and carries on with the same round and drawing.
- `peerjs.min.js`: PeerJS 1.5.5, unchanged. The browsers talk directly; the free PeerJS server only introduces them.
  `"peerServer": {"host": "...", "port": 443, "path": "/", "secure": true}` in `settings.json` points to another server.

Pushing to `main` publishes, usually within a minute or two. Players on the old and the new version can be in one game for a few seconds,
so keep the messages (`state`, `art`, `again`, `bye`, `full`, `ping`) and the saved round (`S`) readable by the version before.
