# SimpleDraw

A drawing game for two, at https://evgiz0r.github.io/draw/. Each player draws one half of a picture without seeing the
other half. When both press "I'm finished", the picture opens. Players swap sides every round.

- `settings.json`: title, words, colours, brush sizes. An open game applies a change on the spot, no reload.
- `index.html`: the whole game. An open game reloads itself between strokes and carries on with the same round and drawing.
- `mqtt.min.js`: MQTT.js 5, unchanged. The browsers talk through free public message relays (EMQX, HiveMQ, Mosquitto),
  all at once, so it works on any network. `"relays": ["wss://..."]` in `settings.json` replaces the list. Direct
  browser-to-browser links (WebRTC) were tried first and failed between a phone and a laptop.
  The relays are public: anyone who knows a game's code could read along, so nothing private belongs in a drawing.

Pushing to `main` publishes, usually within a minute or two. Players on the old and the new version can be in one game for a few seconds,
so keep the messages (`state`, `art`, `again`, `bye`, `full`) and the saved round (`S`) readable by the version before.
